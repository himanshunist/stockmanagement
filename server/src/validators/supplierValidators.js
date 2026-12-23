import { body, param } from 'express-validator';
import mongoose from 'mongoose';

const isObjectId = (value) => mongoose.isValidObjectId(value);

export const createSupplierRules = [
  body('name').trim().notEmpty().withMessage('Supplier name is required.').isLength({ max: 120 }),
  body('contactPerson').trim().notEmpty().withMessage('Contact person is required.').isLength({ max: 120 }),
  body('email').trim().notEmpty().withMessage('Email is required.').isEmail().withMessage('Please provide a valid email.').normalizeEmail(),
  body('phone').trim().notEmpty().withMessage('Phone number is required.').isLength({ min: 5, max: 30 }).withMessage('Phone number must be 5-30 characters.'),
  body('address').trim().notEmpty().withMessage('Address is required.').isLength({ max: 300 }),
];

export const updateSupplierRules = [
  param('id').custom(isObjectId).withMessage('Invalid supplier ID.'),
  body('name').optional().trim().notEmpty().withMessage('Supplier name cannot be empty.').isLength({ max: 120 }),
  body('contactPerson').optional().trim().notEmpty().withMessage('Contact person cannot be empty.').isLength({ max: 120 }),
  body('email').optional().trim().notEmpty().withMessage('Email cannot be empty.').isEmail().withMessage('Please provide a valid email.').normalizeEmail(),
  body('phone').optional().trim().notEmpty().withMessage('Phone number cannot be empty.').isLength({ min: 5, max: 30 }).withMessage('Phone number must be 5-30 characters.'),
  body('address').optional().trim().notEmpty().withMessage('Address cannot be empty.').isLength({ max: 300 }),
];

export const supplierIdRules = [
  param('id').custom(isObjectId).withMessage('Invalid supplier ID.'),
];
