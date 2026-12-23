import Supplier from '../models/Supplier.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';

export const listSuppliers = async () => {
  const suppliers = await Supplier.find().sort({ name: 1, createdAt: -1 });
  return suppliers;
};

export const getSupplierById = async (id) => {
  const supplier = await Supplier.findById(id);
  if (!supplier) throw new ApiError(404, 'Supplier not found.');

  const productCount = await Product.countDocuments({ supplierId: id, isArchived: false });
  return { ...supplier.toObject(), productCount };
};

export const createSupplier = async (payload) => {
  const supplier = await Supplier.create({
    name: payload.name?.trim(),
    contactPerson: payload.contactPerson?.trim(),
    email: payload.email?.trim().toLowerCase(),
    phone: payload.phone?.trim(),
    address: payload.address?.trim(),
  });
  return supplier;
};

export const updateSupplier = async (id, payload) => {
  const supplier = await Supplier.findById(id);
  if (!supplier) throw new ApiError(404, 'Supplier not found.');

  const fields = ['name', 'contactPerson', 'email', 'phone', 'address'];
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(payload, field)) {
      supplier[field] = typeof payload[field] === 'string' ? payload[field].trim() : payload[field];
    }
  }
  if (supplier.email) supplier.email = supplier.email.toLowerCase();

  await supplier.save();
  return supplier;
};

export const deleteSupplier = async (id) => {
  const supplier = await Supplier.findById(id);
  if (!supplier) throw new ApiError(404, 'Supplier not found.');

  const linkedProducts = await Product.countDocuments({ supplierId: id });
  if (linkedProducts > 0) {
    throw new ApiError(
      409,
      `Cannot delete supplier because ${linkedProducts} product(s) are still linked. Reassign or remove those products first.`,
      { linkedProducts }
    );
  }

  await supplier.deleteOne();
  return supplier;
};
