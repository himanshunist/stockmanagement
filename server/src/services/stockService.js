import mongoose from 'mongoose';
import Product from '../models/Product.js';
import StockMovement from '../models/StockMovement.js';
import ApiError from '../utils/ApiError.js';

const isTransactionUnsupportedError = (error) => {
  const msg = String(error?.message || '');
  return (
    msg.includes('Transaction numbers are only allowed on a replica set member or mongos') ||
    msg.includes('Transaction support is not available') ||
    msg.includes('does not support transactions')
  );
};

export const stockIn = async (payload) => adjustStock('IN', payload);
export const stockOut = async (payload) => adjustStock('OUT', payload);

const adjustStock = async (type, payload) => {
  const { productId, quantity, reason, reference = '', notes = '', requestId = null } = payload;

  // Defensive validation (validators should catch these first)
  if (!mongoose.isValidObjectId(productId)) throw new ApiError(400, 'Invalid product ID.');
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new ApiError(400, 'Quantity must be a positive integer.');
  }
  if (!reason || !String(reason).trim()) throw new ApiError(400, 'Reason is required.');

  const normalized = {
    productId,
    quantity,
    reason: String(reason).trim(),
    reference: String(reference || '').trim(),
    notes: String(notes || '').trim(),
    requestId: requestId ? String(requestId).trim() : null,
  };

  try {
    return await runInTransaction(type, normalized);
  } catch (error) {
    // Fallback for local MongoDB without replica set. This keeps the atomic
    // conditional quantity update (no oversell) and compensates if movement
    // creation fails. Transactional mode is preferred; see README for setup.
    if (isTransactionUnsupportedError(error)) {
      console.warn('[stock] Transactions unavailable; using fallback atomic update mode.');
      return await runWithoutTransaction(type, normalized);
    }
    throw error;
  }
};

const runInTransaction = async (type, payload) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await applyStockChange(type, payload, session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};

const applyStockChange = async (type, payload, session = null) => {
  const { productId, quantity, reason, reference, notes, requestId } = payload;

  const filter = { _id: productId, isArchived: false };
  if (type === 'OUT') {
    filter.quantity = { $gte: quantity };
  }

  const update = { $inc: { quantity: type === 'IN' ? quantity : -quantity } };
  const options = { new: false };
  if (session) options.session = session;

  const previousProduct = await Product.findOneAndUpdate(filter, update, options);

  if (!previousProduct) {
    // Distinguish not found/archived vs insufficient stock
    const existing = await Product.findById(productId).session(session);
    if (!existing) throw new ApiError(404, 'Product not found.');
    if (existing.isArchived) throw new ApiError(400, 'Cannot adjust stock for an archived product.');
    if (type === 'OUT') {
      throw new ApiError(400, `Insufficient stock. Available: ${existing.quantity}, requested: ${quantity}.`, {
        available: existing.quantity,
        requested: quantity,
      });
    }
    throw new ApiError(409, 'Unable to update product stock. Please try again.');
  }

  const previousQuantity = previousProduct.quantity;
  const newQuantity = type === 'IN' ? previousQuantity + quantity : previousQuantity - quantity;

  const movementDoc = {
    productId,
    type,
    quantity,
    reason,
    previousQuantity,
    newQuantity,
    reference,
    notes,
    requestId,
  };

  const created = await StockMovement.create([movementDoc], session ? { session } : undefined);
  const movement = created[0];

  const product = await Product.findById(productId)
    .session(session)
    .populate('supplierId', 'name contactPerson email phone');

  return { product, movement };
};

const runWithoutTransaction = async (type, payload) => {
  // Atomic conditional update prevents oversell/race conditions on quantity.
  // We compensate the quantity update if movement creation fails.
  const { productId, quantity, reason, reference, notes, requestId } = payload;

  const filter = { _id: productId, isArchived: false };
  if (type === 'OUT') {
    filter.quantity = { $gte: quantity };
  }

  const update = { $inc: { quantity: type === 'IN' ? quantity : -quantity } };
  const previousProduct = await Product.findOneAndUpdate(filter, update, { new: false });

  if (!previousProduct) {
    const existing = await Product.findById(productId);
    if (!existing) throw new ApiError(404, 'Product not found.');
    if (existing.isArchived) throw new ApiError(400, 'Cannot adjust stock for an archived product.');
    if (type === 'OUT') {
      throw new ApiError(400, `Insufficient stock. Available: ${existing.quantity}, requested: ${quantity}.`, {
        available: existing.quantity,
        requested: quantity,
      });
    }
    throw new ApiError(409, 'Unable to update product stock. Please try again.');
  }

  const previousQuantity = previousProduct.quantity;
  const newQuantity = type === 'IN' ? previousQuantity + quantity : previousQuantity - quantity;

  try {
    const movement = await StockMovement.create({
      productId,
      type,
      quantity,
      reason,
      previousQuantity,
      newQuantity,
      reference,
      notes,
      requestId,
    });

    const product = await Product.findById(productId).populate('supplierId', 'name contactPerson email phone');
    return { product, movement };
  } catch (err) {
    // Compensation: roll back quantity change.
    const rollbackInc = type === 'IN' ? -quantity : quantity;
    await Product.findByIdAndUpdate(productId, { $inc: { quantity: rollbackInc } });
    throw err;
  }
};

export const listMovements = async (query) => {
  const {
    page = 1,
    limit = 20,
    productId,
    type,
    startDate,
    endDate,
  } = query;

  const filter = {};
  if (productId) filter.productId = productId;
  if (type) filter.type = type;
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      // If date-only string was passed, include the full day.
      if (String(endDate).length <= 10) {
        end.setHours(23, 59, 59, 999);
      }
      filter.createdAt.$lte = end;
    }
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    StockMovement.find(filter)
      .populate('productId', 'name sku category isArchived')
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),
    StockMovement.countDocuments(filter),
  ]);

  return {
    items,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};
