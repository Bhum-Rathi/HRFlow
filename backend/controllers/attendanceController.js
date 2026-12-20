import Attendance from '../models/Attendance.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { assertObjectId } from '../middleware/validateMiddleware.js';
import { getDateKey, parseDateOnly } from '../utils/dateUtils.js';
import env from '../config/env.js';

const FULL_DAY_HOURS = 6;

/**
 * @desc    Employee checks in for the current day (in APP_TIMEZONE)
 * @route   POST /api/v1/attendance/check-in
 * @access  Employee
 */
export const checkIn = asyncHandler(async (req, res) => {
  const now = new Date();
  const dateKey = getDateKey(now);

  const existing = await Attendance.findOne({
    employee: req.employee._id,
    dateKey,
  });

  if (existing) {
    throw new ApiError(409, `You have already checked in for ${dateKey}.`);
  }

  const record = await Attendance.create({
    employee: req.employee._id,
    dateKey,
    checkInTime: now,
    status: 'Incomplete',
  });

  sendSuccess(res, 201, 'Checked in successfully.', record, { timezone: env.appTimezone });
});

/**
 * @desc    Employee checks out for the current day and computes totalHours
 * @route   POST /api/v1/attendance/check-out
 * @access  Employee
 */
export const checkOut = asyncHandler(async (req, res) => {
  const now = new Date();
  const dateKey = getDateKey(now);

  const record = await Attendance.findOne({
    employee: req.employee._id,
    dateKey,
  });

  if (!record) {
    throw new ApiError(400, `Cannot check out because no active check-in exists for ${dateKey}.`);
  }

  if (record.checkOutTime) {
    throw new ApiError(409, `You have already checked out for ${dateKey}.`);
  }

  const diffMs = Math.max(0, now.getTime() - record.checkInTime.getTime());
  const totalHours = Number((diffMs / (1000 * 60 * 60)).toFixed(2));

  record.checkOutTime = now;
  record.totalHours = totalHours;
  record.status = totalHours >= FULL_DAY_HOURS ? 'Present' : 'Half Day';

  await record.save();

  sendSuccess(res, 200, 'Checked out successfully.', record, { timezone: env.appTimezone });
});

/**
 * @desc    Employee views today's attendance and history
 * @route   GET /api/v1/attendance/me
 * @access  Employee
 */
export const getMyAttendance = asyncHandler(async (req, res) => {
  const todayKey = getDateKey();
  const { from = '', to = '' } = req.query;

  const filter = { employee: req.employee._id };
  if (from || to) {
    filter.dateKey = {};
    if (from) {
      if (!parseDateOnly(from)) throw new ApiError(400, 'Invalid "from" date (use YYYY-MM-DD).');
      filter.dateKey.$gte = from;
    }
    if (to) {
      if (!parseDateOnly(to)) throw new ApiError(400, 'Invalid "to" date (use YYYY-MM-DD).');
      filter.dateKey.$lte = to;
    }
  }

  const [todayRecord, history] = await Promise.all([
    Attendance.findOne({ employee: req.employee._id, dateKey: todayKey }),
    Attendance.find(filter).sort({ dateKey: -1 }).limit(90),
  ]);

  const totalHours = Number(history.reduce((sum, r) => sum + (r.totalHours || 0), 0).toFixed(2));

  sendSuccess(res, 200, 'Attendance records retrieved.', {
    todayKey,
    timezone: env.appTimezone,
    todayRecord: todayRecord || null,
    summary: {
      totalRecords: history.length,
      presentDays: history.filter((r) => r.status === 'Present').length,
      halfDays: history.filter((r) => r.status === 'Half Day').length,
      incompleteDays: history.filter((r) => r.status === 'Incomplete').length,
      totalHours,
    },
    history,
  });
});

/**
 * @desc    HR views all attendance records with employee/date filters & summary
 * @route   GET /api/v1/attendance
 * @access  HR
 */
export const getAllAttendance = asyncHandler(async (req, res) => {
  const { employee = '', date = '', from = '', to = '' } = req.query;
  const filter = {};

  if (employee.trim()) {
    assertObjectId(employee.trim(), 'employee ID');
    filter.employee = employee.trim();
  }

  if (date.trim()) {
    if (!parseDateOnly(date.trim())) {
      throw new ApiError(400, 'Invalid "date" filter (use YYYY-MM-DD).');
    }
    filter.dateKey = date.trim();
  } else if (from || to) {
    filter.dateKey = {};
    if (from) {
      if (!parseDateOnly(from)) throw new ApiError(400, 'Invalid "from" date (use YYYY-MM-DD).');
      filter.dateKey.$gte = from;
    }
    if (to) {
      if (!parseDateOnly(to)) throw new ApiError(400, 'Invalid "to" date (use YYYY-MM-DD).');
      filter.dateKey.$lte = to;
    }
  }

  const records = await Attendance.find(filter)
    .populate({
      path: 'employee',
      select: 'fullName email employeeCode designation department',
      populate: { path: 'department', select: 'name' },
    })
    .sort({ dateKey: -1, checkInTime: -1 })
    .limit(500);

  const summary = {
    totalRecords: records.length,
    presentCount: records.filter((r) => r.status === 'Present').length,
    halfDayCount: records.filter((r) => r.status === 'Half Day').length,
    incompleteCount: records.filter((r) => r.status === 'Incomplete').length,
    totalHours: Number(records.reduce((sum, r) => sum + (r.totalHours || 0), 0).toFixed(2)),
  };

  sendSuccess(res, 200, 'Attendance records retrieved.', {
    timezone: env.appTimezone,
    summary,
    records,
  });
});
