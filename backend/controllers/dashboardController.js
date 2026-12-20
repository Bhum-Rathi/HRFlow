import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import LeaveRequest from '../models/LeaveRequest.js';
import Attendance from '../models/Attendance.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getDateKey } from '../utils/dateUtils.js';

/**
 * @desc    HR Dashboard live analytics aggregated directly from MongoDB
 * @route   GET /api/v1/dashboard/hr
 * @access  HR
 */
export const getHrDashboard = asyncHandler(async (_req, res) => {
  const [
    totalEmployees,
    activeEmployees,
    totalDepartments,
    leaveStatusAgg,
    recentEmployees,
    recentLeaves,
    departmentStats,
  ] = await Promise.all([
    Employee.countDocuments(),
    Employee.countDocuments({ status: 'Active' }),
    Department.countDocuments(),
    LeaveRequest.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Employee.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('department', 'name')
      .select('employeeCode fullName email designation status joiningDate department createdAt'),
    LeaveRequest.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate({
        path: 'employee',
        select: 'fullName employeeCode email department',
        populate: { path: 'department', select: 'name' },
      }),
    Department.aggregate([
      {
        $lookup: {
          from: 'employees',
          localField: '_id',
          foreignField: 'department',
          as: 'employees',
        },
      },
      {
        $project: {
          _id: 1,
          name: 1,
          employeeCount: { $size: '$employees' },
          activeCount: {
            $size: {
              $filter: {
                input: '$employees',
                as: 'emp',
                cond: { $eq: ['$$emp.status', 'Active'] },
              },
            },
          },
        },
      },
      { $sort: { employeeCount: -1, name: 1 } },
    ]),
  ]);

  const leaveCounts = {
    pending: 0,
    approved: 0,
    rejected: 0,
  };
  for (const row of leaveStatusAgg) {
    if (row._id === 'Pending') leaveCounts.pending = row.count;
    if (row._id === 'Approved') leaveCounts.approved = row.count;
    if (row._id === 'Rejected') leaveCounts.rejected = row.count;
  }

  sendSuccess(res, 200, 'HR dashboard metrics retrieved.', {
    stats: {
      totalEmployees,
      activeEmployees,
      totalDepartments,
      pendingLeaves: leaveCounts.pending,
      approvedLeaves: leaveCounts.approved,
      rejectedLeaves: leaveCounts.rejected,
    },
    recentEmployees,
    recentLeaves,
    departmentStats,
  });
});

/**
 * @desc    Employee Dashboard summary for the currently signed-in employee
 * @route   GET /api/v1/dashboard/employee
 * @access  Employee
 */
export const getEmployeeDashboard = asyncHandler(async (req, res) => {
  const todayKey = getDateKey();

  if (!req.employee) {
    return sendSuccess(res, 200, 'Employee dashboard loaded (no employee profile linked yet).', {
      profileLinked: false,
      todayKey,
      todayAttendance: null,
      leaveSummary: { pending: 0, approved: 0, rejected: 0 },
      recentLeaves: [],
      recentAttendance: [],
    });
  }

  const employeeId = req.employee._id;

  const [employee, todayAttendance, leaveAgg, recentLeaves, recentAttendance] = await Promise.all([
    Employee.findById(employeeId).populate('department', 'name'),
    Attendance.findOne({ employee: employeeId, dateKey: todayKey }),
    LeaveRequest.aggregate([
      { $match: { employee: employeeId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    LeaveRequest.find({ employee: employeeId }).sort({ createdAt: -1 }).limit(5),
    Attendance.find({ employee: employeeId }).sort({ dateKey: -1 }).limit(7),
  ]);

  const leaveSummary = { pending: 0, approved: 0, rejected: 0 };
  for (const row of leaveAgg) {
    if (row._id === 'Pending') leaveSummary.pending = row.count;
    if (row._id === 'Approved') leaveSummary.approved = row.count;
    if (row._id === 'Rejected') leaveSummary.rejected = row.count;
  }

  sendSuccess(res, 200, 'Employee dashboard retrieved.', {
    profileLinked: true,
    employee,
    todayKey,
    todayAttendance: todayAttendance || null,
    leaveSummary,
    recentLeaves,
    recentAttendance,
  });
});
