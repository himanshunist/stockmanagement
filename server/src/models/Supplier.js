import mongoose from 'mongoose';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const supplierSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Supplier name is required.'],
      trim: true,
      maxlength: [120, 'Supplier name must be 120 characters or less.'],
    },
    contactPerson: {
      type: String,
      required: [true, 'Contact person is required.'],
      trim: true,
      maxlength: [120, 'Contact person must be 120 characters or less.'],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      trim: true,
      lowercase: true,
      match: [emailRegex, 'Please provide a valid email address.'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required.'],
      trim: true,
      maxlength: [30, 'Phone number must be 30 characters or less.'],
    },
    address: {
      type: String,
      required: [true, 'Address is required.'],
      trim: true,
      maxlength: [300, 'Address must be 300 characters or less.'],
    },
  },
  { timestamps: true }
);

supplierSchema.index({ name: 1 });
supplierSchema.index({ email: 1 });

const Supplier = mongoose.model('Supplier', supplierSchema);

export default Supplier;
