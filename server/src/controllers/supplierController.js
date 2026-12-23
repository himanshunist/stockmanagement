import asyncHandler from '../utils/asyncHandler.js';
import * as supplierService from '../services/supplierService.js';

export const listSuppliers = asyncHandler(async (req, res) => {
  const suppliers = await supplierService.listSuppliers();
  res.json({ success: true, data: suppliers });
});

export const getSupplier = asyncHandler(async (req, res) => {
  const supplier = await supplierService.getSupplierById(req.params.id);
  res.json({ success: true, data: supplier });
});

export const createSupplier = asyncHandler(async (req, res) => {
  const supplier = await supplierService.createSupplier(req.body);
  res.status(201).json({
    success: true,
    message: 'Supplier created successfully.',
    data: supplier,
  });
});

export const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await supplierService.updateSupplier(req.params.id, req.body);
  res.json({
    success: true,
    message: 'Supplier updated successfully.',
    data: supplier,
  });
});

export const deleteSupplier = asyncHandler(async (req, res) => {
  await supplierService.deleteSupplier(req.params.id);
  res.json({
    success: true,
    message: 'Supplier deleted successfully.',
    data: { id: req.params.id },
  });
});
