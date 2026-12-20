import LeaveRequest from '../models/LeaveRequest.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { assertObjectId, requireFields } from '../middleware/validateMiddleware.js';
import { countInclusiveDays, parseDateOnly } from '../utils/dateUtils.js';

const VALID_LEAVE_TYPES = ['Casual Leave', 'Sick Leave', 'Other'];
const VALID_STATUSES = ['Pending', 'Approved', 'Rejected'];

/**
 * @desc    Employee applies for leave with date and overlap validation
 * @route   POST /api/v1/leaves
 * @access  Employee (requires linked Employee profile)
 */
export const applyLeave = asyncHandler(async (req, res) => {
  requireFields(req.body, ['leaveType', 'startDate', 'endDate', 'reason']);

  const { leaveType } = req.body;
  const reason = String(req.body.reason).trim();

  if (!VALID_LEAVE_TYPES.includes(leaveType)) {
    throw new ApiError(400, 'Leave type must be Casual Leave, Sick Leave, or Other.');
  }
  if (reason.length < 5) {
    throw new ApiError(400, 'Please provide a reason of at least 5 characters.');
  }

  const startDate = parseDateOnly(String(req.body.startDate));
  const endDate = parseDateOnly(String(req.body.endDate));

  if (!startDate || !endDate) {
    throw new ApiError(400, 'Start date and end date must be valid dates in YYYY-MM-DD format.');
  }
  if (endDate.getTime() < startDate.getTime()) {
    throw new ApiError(400, 'End date cannot be earlier than start date.');
  }

  // Prevent overlapping Pending or Approved requests for the same employee
  const overlap = await LeaveRequest.findOne({
    employee: req.employee._id,
    status: { $in: ['Pending', 'Approved'] },
    startDate: { $lte: endDate },
    endDate: { $gte: startDate },
  });

  if (overlap) {
    const existingStart = overlap.startDate.toISOString().slice(0, 10);
    const existingEnd = overlap.endDate.toISOString().slice(0, 10);
    throw new ApiError(
      409,
      `Leave dates overlap with an existing ${overlap.status} request (${existingStart} to ${existingEnd}).`
    );
  }

  const totalDays = countInclusiveDays(startDate, endDate);

  const leave = await LeaveRequest.create({
    employee: req.employee._id,
    leaveType,
    startDate,
    endDate,
    totalDays,
    reason,
    status: 'Pending',
  });

  sendSuccess(res, 201, 'Leave application submitted successfully.', leave);
});

/**
 * @desc    Employee views their own leave history
 * @route   GET /api/v1/leaves/me
 * @access  Employee
 */
export const getMyLeaves = asyncHandler(async (req, res) => {
  const { status = '' } = req.query;
  const filter = { employee: req.employee._id };

  if (status.trim()) {
    if (!VALID_STATUSES.includes(status.trim())) {
      throw new ApiError(400, 'Invalid leave status filter.');
    }
    filter.status = status.trim();
  }

  const leaves = await LeaveRequest.find(filter)
    .populate('reviewedBy', 'name email')
    .sort({ createdAt: -1 });

  sendSuccess(res, 200, 'Leave history retrieved.', leaves);
});

/**
 * @desc    HR views all leave requests with optional filters
 * @route   GET /api/v1/leaves
 * @access  HR
 */
export const getAllLeaves = asyncHandler(async (req, res) => {
  const { status = '', employee = '' } = req.query;
  const filter = {};

  if (status.trim()) {
    if (!VALID_STATUSES.includes(status.trim())) {
      throw new ApiError(400, 'Invalid leave status filter.');
    }
    filter.status = status.trim();
  }

  if (employee.trim()) {
    assertObjectId(employee.trim(), 'employee ID');
    filter.employee = employee.trim();
  }

  const leaves = await LeaveRequest.find(filter)
    .populate({
      path: 'employee',
      select: 'fullName email employeeCode designation department',
      populate: { path: 'department', select: 'name' },
    })
    .populate('reviewedBy', 'name email')
    .sort({ createdAt: -1 });

  sendSuccess(res, 200, 'Leave requests retrieved.', leaves);
});

/**
 * @desc    HR approves or rejects a pending leave request
 * @route   PATCH /api/v1/leaves/:id/review
 * @access  HR
 */
export const reviewLeave = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'leave request ID');
  requireFields(req.body, ['status']);

  const { status } = req.body;
  const rejectionReason = String(req.body.rejectionReason || '').trim();

  if (!['Approved', 'Rejected'].includes(status)) {
    throw new ApiError(400, 'Review status must be either "Approved" or "Rejected".');
  }

  if (status === 'Rejected' && !rejectionReason) {
    throw new ApiError(400, 'A rejection reason is required when rejecting a leave request.');
  }

  const leave = await LeaveRequest.findById(req.params.id);
  if (!leave) {
    throw new ApiError(404, 'Leave request not found.');
  }

  if (leave.status !== 'Pending') {
    throw new ApiError(409, `This leave request has already been ${leave.status.toLowerCase()}.`);
  }

  leave.status = status;
  leave.rejectionReason = status === 'Rejected' ? rejectionReason : '';
  leave.reviewedBy = req.user._id;
  leave.reviewedAt = new Date();

  await leave.save();

  const updated = await LeaveRequest.findById(leave._id)
    .populate({
      path: 'employee',
      select: 'fullName email employeeCode designation department',
      populate: { path: 'department', select: 'name' },
    })
    .populate('reviewedBy', 'name email');

  sendSuccess(res, 200, `Leave request ${status.toLowerCase()} successfully.`, updated);
});
