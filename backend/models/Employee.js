import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema(
  {
    street: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    postalCode: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const employeeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    employeeCode: {
      type: String,
      required: [true, 'Employee code is required.'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required.'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters.'],
      maxlength: [100, 'Full name cannot exceed 100 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address.'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: [25, 'Phone number cannot exceed 25 characters.'],
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required.'],
    },
    designation: {
      type: String,
      required: [true, 'Designation is required.'],
      trim: true,
      maxlength: [100, 'Designation cannot exceed 100 characters.'],
    },
    joiningDate: {
      type: Date,
      required: [true, 'Joining date is required.'],
      default: Date.now,
    },
    status: {
      type: String,
      enum: {
        values: ['Active', 'Inactive', 'On Leave', 'Terminated'],
        message: 'Status must be Active, Inactive, On Leave, or Terminated.',
      },
      default: 'Active',
    },
    address: {
      type: addressSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Sparse unique index allows HR to create an employee record before linking a login account
employeeSchema.index({ user: 1 }, { unique: true, sparse: true });
employeeSchema.index({ department: 1, status: 1 });
employeeSchema.index({ fullName: 1, email: 1 });

const Employee = mongoose.model('Employee', employeeSchema);
export default Employee;
