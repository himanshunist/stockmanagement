import mongoose from 'mongoose';
import Product from '../models/Product.js';
import StockMovement from '../models/StockMovement.js';
import Supplier from '../models/Supplier.js';
import ApiError from '../utils/ApiError.js';

const SORT_MAP = {
  name: 'name',
  price: 'sellingPrice',
  quantity: 'quantity',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  sku: 'sku',
};

export const listProducts = async (query) => {
  const {
    page = 1,
    limit = 10,
    search = '',
    category,
    stockStatus = 'all',
    sortBy = 'createdAt',
    sortOrder = 'desc',
    includeArchived = false,
  } = query;

  const filter = {};
  if (!includeArchived) filter.isArchived = false;

  if (search) {
    const safe = String(search).trim();
    filter.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { sku: { $regex: safe, $options: 'i' } },
    ];
  }

  if (category) {
    filter.category = category;
  }

  if (stockStatus === 'out-of-stock') {
    filter.quantity = 0;
  } else if (stockStatus === 'low') {
    // Low stock includes out-of-stock items (quantity <= reorderLevel).
    filter.$expr = { $lte: ['$quantity', '$reorderLevel'] };
  } else if (stockStatus === 'in-stock') {
    filter.$expr = { $gt: ['$quantity', '$reorderLevel'] };
  }
  // 'all' means no stock status filter

  const sortField = SORT_MAP[sortBy] || 'createdAt';
  const sort = { [sortField]: sortOrder === 'asc' ? 1 : -1, _id: 1 };

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate('supplierId', 'name contactPerson email phone')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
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

export const getProductById = async (id) => {
  const product = await Product.findById(id).populate('supplierId', 'name contactPerson email phone address');
  if (!product) throw new ApiError(404, 'Product not found.');
  return product;
};

export const createProduct = async (payload) => {
  const data = normalizeProductPayload(payload);

  if (data.supplierId) {
    await assertSupplierExists(data.supplierId);
  }

  // Ensure SKU uniqueness is checked clearly (also enforced by index)
  const existing = await Product.findOne({ sku: data.sku });
  if (existing) {
    throw new ApiError(409, 'A product with this SKU already exists.', { field: 'sku', value: data.sku });
  }

  const product = await Product.create(data);
  return product.populate('supplierId', 'name contactPerson email phone');
};

export const updateProduct = async (id, payload) => {
  const product = await Product.findById(id);
  if (!product) throw new ApiError(404, 'Product not found.');

  const data = normalizeProductPayload(payload, { partial: true });

  if (data.supplierId) {
    await assertSupplierExists(data.supplierId);
  }

  if (data.sku && data.sku !== product.sku) {
    const existing = await Product.findOne({ sku: data.sku, _id: { $ne: id } });
    if (existing) {
      throw new ApiError(409, 'A product with this SKU already exists.', { field: 'sku', value: data.sku });
    }
  }

  // Do not allow direct quantity edits through normal update to preserve stock integrity.
  // Quantity changes must go through stock in/out endpoints.
  if (Object.prototype.hasOwnProperty.call(data, 'quantity')) {
    delete data.quantity;
  }

  Object.assign(product, data);
  await product.save();
  return product.populate('supplierId', 'name contactPerson email phone');
};

export const deleteProduct = async (id) => {
  const product = await Product.findById(id);
  if (!product) throw new ApiError(404, 'Product not found.');

  // Preserve historical inventory records: if movements exist, archive instead of hard delete.
  const movementCount = await StockMovement.countDocuments({ productId: id });
  if (movementCount > 0) {
    if (product.isArchived) {
      return { archived: true, product, message: 'Product is already archived.' };
    }
    product.isArchived = true;
    await product.save();
    return { archived: true, product, message: 'Product archived because stock history exists.' };
  }

  await product.deleteOne();
  return { archived: false, product, message: 'Product deleted.' };
};

export const getProductCategories = async () => {
  const categories = await Product.distinct('category', { isArchived: false });
  return categories.filter(Boolean).sort((a, b) => a.localeCompare(b));
};

const normalizeProductPayload = (payload, { partial = false } = {}) => {
  const data = {};
  const fields = ['name', 'sku', 'category', 'description', 'unitCost', 'sellingPrice', 'quantity', 'reorderLevel', 'supplierId'];

  for (const field of fields) {
    if (partial && !Object.prototype.hasOwnProperty.call(payload, field)) continue;
    if (!partial && !Object.prototype.hasOwnProperty.call(payload, field)) continue;
    data[field] = payload[field];
  }

  if (typeof data.sku === 'string') {
    data.sku = data.sku.trim().toUpperCase();
  }
  if (typeof data.name === 'string') data.name = data.name.trim();
  if (typeof data.category === 'string') data.category = data.category.trim();
  if (typeof data.description === 'string') data.description = data.description.trim();
  if (data.supplierId === '' || data.supplierId === undefined) data.supplierId = null;

  return data;
};

const assertSupplierExists = async (supplierId) => {
  if (!mongoose.isValidObjectId(supplierId)) {
    throw new ApiError(400, 'Invalid supplier ID.');
  }
  const supplier = await Supplier.findById(supplierId).select('_id');
  if (!supplier) {
    throw new ApiError(400, 'Selected supplier does not exist.');
  }
};
