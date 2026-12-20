import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Department name is required.'],
      trim: true,
      minlength: [2, 'Department name must be at least 2 characters.'],
      maxlength: [80, 'Department name cannot exceed 80 characters.'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters.'],
      default: '',
    },
    head: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null,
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

// Case-insensitive unique index on department name
departmentSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

const Department = mongoose.model('Department', departmentSchema);
export default Department;
