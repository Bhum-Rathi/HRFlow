import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: [true, 'Employee reference is required.'],
    },
    dateKey: {
      type: String,
      required: [true, 'Date key (YYYY-MM-DD) is required.'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'dateKey must be formatted as YYYY-MM-DD.'],
    },
    checkInTime: {
      type: Date,
      required: [true, 'Check-in time is required.'],
    },
    checkOutTime: {
      type: Date,
      default: null,
    },
    totalHours: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: {
        values: ['Present', 'Half Day', 'Absent', 'Incomplete'],
        message: 'Status must be Present, Half Day, Absent, or Incomplete.',
      },
      default: 'Incomplete',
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

// Guarantees at most one attendance record per employee per day in APP_TIMEZONE
attendanceSchema.index({ employee: 1, dateKey: 1 }, { unique: true });
attendanceSchema.index({ dateKey: -1 });

const Attendance = mongoose.model('Attendance', attendanceSchema);
export default Attendance;
