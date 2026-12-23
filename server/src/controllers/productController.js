import asyncHandler from '../utils/asyncHandler.js';
import * as productService from '../services/productService.js';

export const listProducts = asyncHandler(async (req, res) => {
  const result = await productService.listProducts(req.query);
  res.json({
    success: true,
    data: result.items,
    meta: result.meta,
  });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await productService.getProductById(req.params.id);
  res.json({ success: true, data: product });
});

export const createProduct = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(req.body);
  res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    data: product,
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(req.params.id, req.body);
  res.json({
    success: true,
    message: 'Product updated successfully.',
    data: product,
  });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const result = await productService.deleteProduct(req.params.id);
  res.json({
    success: true,
    message: result.message,
    data: { id: req.params.id, archived: result.archived },
  });
});

export const getCategories = asyncHandler(async (req, res) => {
  const categories = await productService.getProductCategories();
  res.json({ success: true, data: categories });
});
