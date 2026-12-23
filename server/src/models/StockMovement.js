import mongoose from 'mongoose';

const stockMovementSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product is required.'],
      index: true,
    },
    type: {
      type: String,
      required: [true, 'Movement type is required.'],
      enum: {
        values: ['IN', 'OUT'],
        message: 'Movement type must be IN or OUT.',
      },
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required.'],
      min: [1, 'Quantity must be a positive integer.'],
      validate: {
        validator: Number.isInteger,
        message: 'Quantity must be an integer.',
      },
    },
    reason: {
      type: String,
      required: [true, 'Reason is required.'],
      trim: true,
      maxlength: [200, 'Reason must be 200 characters or less.'],
    },
    previousQuantity: {
      type: Number,
      required: true,
      min: [0, 'Previous quantity cannot be negative.'],
      validate: {
        validator: Number.isInteger,
        message: 'Previous quantity must be an integer.',
      },
    },
    newQuantity: {
      type: Number,
      required: true,
      min: [0, 'New quantity cannot be negative.'],
      validate: {
        validator: Number.isInteger,
        message: 'New quantity must be an integer.',
      },
    },
    reference: {
      type: String,
      trim: true,
      maxlength: [120, 'Reference must be 120 characters or less.'],
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes must be 500 characters or less.'],
      default: '',
    },
    requestId: {
      type: String,
      trim: true,
      maxlength: [100, 'Request ID must be 100 characters or less.'],
      default: null,
    },
  },
  { timestamps: true }
);

stockMovementSchema.index({ createdAt: -1 });
stockMovementSchema.index({ type: 1, createdAt: -1 });
stockMovementSchema.index({ productId: 1, createdAt: -1 });
stockMovementSchema.index(
  { productId: 1, type: 1, requestId: 1 },
  {
    unique: true,
    partialFilterExpression: { requestId: { $type: 'string' } },
  }
);

const StockMovement = mongoose.model('StockMovement', stockMovementSchema);

export default StockMovement;
