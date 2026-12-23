import asyncHandler from '../utils/asyncHandler.js';
import * as stockService from '../services/stockService.js';

export const stockIn = asyncHandler(async (req, res) => {
  const result = await stockService.stockIn(req.body);
  res.status(201).json({
    success: true,
    message: 'Stock added successfully.',
    data: result,
  });
});

export const stockOut = asyncHandler(async (req, res) => {
  const result = await stockService.stockOut(req.body);
  res.status(201).json({
    success: true,
    message: 'Stock removed successfully.',
    data: result,
  });
});

export const listMovements = asyncHandler(async (req, res) => {
  const result = await stockService.listMovements(req.query);
  res.json({
    success: true,
    data: result.items,
    meta: result.meta,
  });
});
