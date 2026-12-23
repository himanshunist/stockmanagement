import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  // Mongoose bad ObjectId
  if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Mongoose schema validation
  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // Duplicate key (e.g. SKU)
  if (err?.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyValue || {});
    const field = fields[0] || 'field';
    message = `A record with this ${field} already exists.`;
    details = { field, value: err.keyValue?.[field] };
  }

  // Malformed JSON body
  if (err?.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON in request body.';
  }

  const isProduction = process.env.NODE_ENV === 'production';
  if (statusCode >= 500 && !isProduction) {
    console.error('Server error:', err);
  } else if (statusCode >= 500) {
    console.error('Server error:', err.message);
  }

  const payload = {
    success: false,
    message,
  };

  if (details) payload.details = details;
  if (!isProduction && statusCode >= 500) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
};

export default errorHandler;
