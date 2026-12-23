import { body, param, query } from 'express-validator';
import mongoose from 'mongoose';

const isObjectId = (value) => mongoose.isValidObjectId(value);

export const createProductRules = [
  body('name').trim().notEmpty().withMessage('Product name is required.').isLength({ max: 120 }),
  body('sku').trim().notEmpty().withMessage('SKU is required.').isLength({ max: 40 }),
  body('category').trim().notEmpty().withMessage('Category is required.').isLength({ max: 60 }),
  body('description').optional({ values: 'falsy' }).isString().trim().isLength({ max: 1000 }),
  body('unitCost')
    .notEmpty().withMessage('Unit cost is required.')
    .isFloat({ min: 0 }).withMessage('Unit cost must be a non-negative number.')
    .toFloat(),
  body('sellingPrice')
    .notEmpty().withMessage('Selling price is required.')
    .isFloat({ min: 0 }).withMessage('Selling price must be a non-negative number.')
    .toFloat(),
  body('quantity')
    .optional()
    .isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer.')
    .toInt(),
  body('reorderLevel')
    .notEmpty().withMessage('Reorder level is required.')
    .isInt({ min: 0 }).withMessage('Reorder level must be a non-negative integer.')
    .toInt(),
  body('supplierId')
    .optional({ values: 'null' })
    .custom((value) => value === null || value === '' || isObjectId(value))
    .withMessage('Supplier ID must be a valid ID.'),
];

export const updateProductRules = [
  param('id').custom(isObjectId).withMessage('Invalid product ID.'),
  body('name').optional().trim().notEmpty().withMessage('Product name cannot be empty.').isLength({ max: 120 }),
  body('sku').optional().trim().notEmpty().withMessage('SKU cannot be empty.').isLength({ max: 40 }),
  body('category').optional().trim().notEmpty().withMessage('Category cannot be empty.').isLength({ max: 60 }),
  body('description').optional({ values: 'falsy' }).isString().trim().isLength({ max: 1000 }),
  body('unitCost').optional().isFloat({ min: 0 }).withMessage('Unit cost must be a non-negative number.').toFloat(),
  body('sellingPrice').optional().isFloat({ min: 0 }).withMessage('Selling price must be a non-negative number.').toFloat(),
  body('quantity').optional().isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer.').toInt(),
  body('reorderLevel').optional().isInt({ min: 0 }).withMessage('Reorder level must be a non-negative integer.').toInt(),
  body('supplierId')
    .optional({ values: 'null' })
    .custom((value) => value === null || value === '' || isObjectId(value))
    .withMessage('Supplier ID must be a valid ID.'),
];

export const productIdRules = [
  param('id').custom(isObjectId).withMessage('Invalid product ID.'),
];

export const listProductsRules = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('search').optional().isString().trim().isLength({ max: 100 }),
  query('category').optional().isString().trim().isLength({ max: 60 }),
  query('stockStatus').optional().isIn(['all', 'low', 'in-stock', 'out-of-stock']),
  query('sortBy').optional().isIn(['name', 'price', 'quantity', 'createdAt', 'updatedAt', 'sku']),
  query('sortOrder').optional().isIn(['asc', 'desc']),
  query('includeArchived').optional().isBoolean().toBoolean(),
];
