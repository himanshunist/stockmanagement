import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required.'],
      trim: true,
      maxlength: [120, 'Product name must be 120 characters or less.'],
    },
    sku: {
      type: String,
      required: [true, 'SKU is required.'],
      trim: true,
      uppercase: true,
      maxlength: [40, 'SKU must be 40 characters or less.'],
    },
    category: {
      type: String,
      required: [true, 'Category is required.'],
      trim: true,
      maxlength: [60, 'Category must be 60 characters or less.'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description must be 1000 characters or less.'],
      default: '',
    },
    unitCost: {
      type: Number,
      required: [true, 'Unit cost is required.'],
      min: [0, 'Unit cost cannot be negative.'],
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required.'],
      min: [0, 'Selling price cannot be negative.'],
    },
    quantity: {
      type: Number,
      required: true,
      min: [0, 'Quantity cannot be negative.'],
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Quantity must be an integer.',
      },
    },
    reorderLevel: {
      type: Number,
      required: [true, 'Reorder level is required.'],
      min: [0, 'Reorder level cannot be negative.'],
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Reorder level must be an integer.',
      },
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      default: null,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

productSchema.index({ sku: 1 }, { unique: true });
productSchema.index({ name: 1 });
productSchema.index({ category: 1 });
productSchema.index({ isArchived: 1, category: 1 });
productSchema.index({ isArchived: 1, createdAt: -1 });
productSchema.index({ quantity: 1, reorderLevel: 1 });

productSchema.virtual('inventoryValue').get(function inventoryValue() {
  return this.unitCost * this.quantity;
});

productSchema.virtual('isLowStock').get(function isLowStock() {
  return this.quantity <= this.reorderLevel;
});

const Product = mongoose.model('Product', productSchema);

export default Product;
