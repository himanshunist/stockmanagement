import { body, query } from 'express-validator';
import mongoose from 'mongoose';

const isObjectId = (value) => mongoose.isValidObjectId(value);

export const stockOperationRules = [
  body('productId').notEmpty().withMessage('Product is required.').custom(isObjectId).withMessage('Invalid product ID.'),
  body('quantity')
    .notEmpty().withMessage('Quantity is required.')
    .isInt({ min: 1 }).withMessage('Quantity must be a positive integer.')
    .toInt(),
  body('reason').trim().notEmpty().withMessage('Reason is required.').isLength({ max: 200 }).withMessage('Reason must be 200 characters or less.'),
  body('reference').optional({ values: 'falsy' }).isString().trim().isLength({ max: 120 }),
  body('notes').optional({ values: 'falsy' }).isString().trim().isLength({ max: 500 }),
  body('requestId').optional({ values: 'falsy' }).isString().trim().isLength({ max: 100 }),
];

export const movementQueryRules = [
  query('productId').optional().custom(isObjectId).withMessage('Invalid product ID.'),
  query('type').optional().isIn(['IN', 'OUT']).withMessage('Type must be IN or OUT.'),
  query('startDate').optional().isISO8601().withMessage('startDate must be a valid ISO date.').toDate(),
  query('endDate').optional().isISO8601().withMessage('endDate must be a valid ISO date.').toDate(),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];
