import mongoose from 'mongoose';

const leaveRequestSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: [true, 'Employee reference is required.'],
    },
    leaveType: {
      type: String,
      enum: {
        values: ['Casual Leave', 'Sick Leave', 'Other'],
        message: 'Leave type must be Casual Leave, Sick Leave, or Other.',
      },
      required: [true, 'Leave type is required.'],
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required.'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required.'],
    },
    totalDays: {
      type: Number,
      required: true,
      min: [1, 'Leave duration must be at least 1 day.'],
    },
    reason: {
      type: String,
      required: [true, 'Reason for leave is required.'],
      trim: true,
      minlength: [5, 'Please provide a brief reason (at least 5 characters).'],
      maxlength: [1000, 'Reason cannot exceed 1000 characters.'],
    },
    status: {
      type: String,
      enum: {
        values: ['Pending', 'Approved', 'Rejected'],
        message: 'Status must be Pending, Approved, or Rejected.',
      },
      default: 'Pending',
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Rejection reason cannot exceed 500 characters.'],
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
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

leaveRequestSchema.index({ employee: 1, startDate: 1, endDate: 1 });
leaveRequestSchema.index({ status: 1, createdAt: -1 });

const LeaveRequest = mongoose.model('LeaveRequest', leaveRequestSchema);
export default LeaveRequest;
