import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import User from '../models/User.js';
import LeaveRequest from '../models/LeaveRequest.js';
import Attendance from '../models/Attendance.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  EMAIL_REGEX,
  assertObjectId,
  escapeRegex,
  requireFields,
} from '../middleware/validateMiddleware.js';

const generateEmployeeCode = async () => {
  const latest = await Employee.findOne({ employeeCode: /^EMP-\d+$/ })
    .sort({ employeeCode: -1 })
    .select('employeeCode');

  if (!latest) return 'EMP-1001';
  const num = Number.parseInt(latest.employeeCode.replace('EMP-', ''), 10);
  return `EMP-${Number.isFinite(num) ? num + 1 : 1001}`;
};

const normalizeAddress = (address) => {
  if (!address || typeof address !== 'object') return {};
  return {
    street: String(address.street || '').trim(),
    city: String(address.city || '').trim(),
    state: String(address.state || '').trim(),
    postalCode: String(address.postalCode || '').trim(),
    country: String(address.country || '').trim(),
  };
};

/**
 * @desc    List employees with search, department, status filters & pagination
 * @route   GET /api/v1/employees
 * @access  HR
 */
export const getEmployees = asyncHandler(async (req, res) => {
  const { search = '', department = '', status = '' } = req.query;
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));

  const filter = {};

  if (search.trim()) {
    const safeRegex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ fullName: safeRegex }, { email: safeRegex }, { employeeCode: safeRegex }];
  }

  if (department.trim()) {
    assertObjectId(department.trim(), 'department ID');
    filter.department = department.trim();
  }

  if (status.trim()) {
    filter.status = status.trim();
  }

  const [employees, total] = await Promise.all([
    Employee.find(filter)
      .populate('department', 'name description')
      .populate('user', 'name email role isActive lastLoginAt')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Employee.countDocuments(filter),
  ]);

  sendSuccess(res, 200, 'Employees retrieved successfully.', employees, {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit) || 1,
  });
});

/**
 * @desc    Get single employee profile by ID
 * @route   GET /api/v1/employees/:id
 * @access  HR
 */
export const getEmployeeById = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'employee ID');

  const employee = await Employee.findById(req.params.id)
    .populate('department', 'name description')
    .populate('user', 'name email role isActive lastLoginAt');

  if (!employee) {
    throw new ApiError(404, 'Employee not found.');
  }

  sendSuccess(res, 200, 'Employee profile retrieved.', employee);
});

/**
 * @desc    Create a new employee (and optionally provision a linked login account)
 * @route   POST /api/v1/employees
 * @access  HR
 */
export const createEmployee = asyncHandler(async (req, res) => {
  requireFields(req.body, ['fullName', 'email', 'department', 'designation']);

  const fullName = String(req.body.fullName).trim();
  const email = String(req.body.email).trim().toLowerCase();
  const departmentId = String(req.body.department).trim();
  const designation = String(req.body.designation).trim();
  const phone = String(req.body.phone || '').trim();
  const status = req.body.status || 'Active';
  const joiningDate = req.body.joiningDate ? new Date(req.body.joiningDate) : new Date();
  const address = normalizeAddress(req.body.address);

  if (!EMAIL_REGEX.test(email)) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }
  if (Number.isNaN(joiningDate.getTime())) {
    throw new ApiError(400, 'Invalid joining date.');
  }

  assertObjectId(departmentId, 'department ID');
  const department = await Department.findById(departmentId);
  if (!department) {
    throw new ApiError(404, 'Selected department does not exist.');
  }

  const duplicate = await Employee.findOne({ email });
  if (duplicate) {
    throw new ApiError(409, 'An employee with this email already exists.');
  }

  let linkedUserId = null;
  let accountCreated = false;

  // Check if an unlinked User account already exists for this email
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    const alreadyLinked = await Employee.findOne({ user: existingUser._id });
    if (!alreadyLinked && existingUser.role === 'employee') {
      linkedUserId = existingUser._id;
    }
  } else if (req.body.createLoginAccount) {
    const temporaryPassword = String(req.body.temporaryPassword || '');
    if (temporaryPassword.length < 8) {
      throw new ApiError(
        400,
        'Temporary password must be at least 8 characters when creating a login account.'
      );
    }

    const newUser = await User.create({
      name: fullName,
      email,
      password: temporaryPassword,
      role: 'employee',
    });
    linkedUserId = newUser._id;
    accountCreated = true;
  }

  const employeeCode = req.body.employeeCode
    ? String(req.body.employeeCode).trim().toUpperCase()
    : await generateEmployeeCode();

  let employee;
  try {
    employee = await Employee.create({
      user: linkedUserId,
      employeeCode,
      fullName,
      email,
      phone,
      department: department._id,
      designation,
      joiningDate,
      status,
      address,
    });
  } catch (err) {
    // Roll back newly created User if Employee creation fails (e.g., duplicate employeeCode)
    if (accountCreated && linkedUserId) {
      await User.findByIdAndDelete(linkedUserId);
    }
    throw err;
  }

  const populated = await Employee.findById(employee._id)
    .populate('department', 'name description')
    .populate('user', 'name email role isActive');

  sendSuccess(
    res,
    201,
    accountCreated
      ? 'Employee and linked login account created successfully.'
      : 'Employee created successfully.',
    populated
  );
});

/**
 * @desc    Update employee details (HR only)
 * @route   PUT /api/v1/employees/:id
 * @access  HR
 */
export const updateEmployee = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'employee ID');

  const employee = await Employee.findById(req.params.id);
  if (!employee) {
    throw new ApiError(404, 'Employee not found.');
  }

  if (req.body.fullName !== undefined) {
    const fullName = String(req.body.fullName).trim();
    if (fullName.length < 2) throw new ApiError(400, 'Full name must be at least 2 characters.');
    employee.fullName = fullName;
  }

  if (req.body.email !== undefined) {
    const email = String(req.body.email).trim().toLowerCase();
    if (!EMAIL_REGEX.test(email)) throw new ApiError(400, 'Please provide a valid email address.');
    const duplicate = await Employee.findOne({ email, _id: { $ne: employee._id } });
    if (duplicate) throw new ApiError(409, 'Another employee already uses this email.');
    employee.email = email;
  }

  if (req.body.phone !== undefined) {
    employee.phone = String(req.body.phone).trim();
  }

  if (req.body.department !== undefined) {
    assertObjectId(String(req.body.department), 'department ID');
    const department = await Department.findById(req.body.department);
    if (!department) throw new ApiError(404, 'Selected department does not exist.');
    employee.department = department._id;
  }

  if (req.body.designation !== undefined) {
    const designation = String(req.body.designation).trim();
    if (!designation) throw new ApiError(400, 'Designation cannot be empty.');
    employee.designation = designation;
  }

  if (req.body.joiningDate !== undefined) {
    const parsedDate = new Date(req.body.joiningDate);
    if (Number.isNaN(parsedDate.getTime())) throw new ApiError(400, 'Invalid joining date.');
    employee.joiningDate = parsedDate;
  }

  if (req.body.status !== undefined) {
    employee.status = req.body.status;
  }

  if (req.body.address !== undefined) {
    employee.address = normalizeAddress(req.body.address);
  }

  await employee.save();

  const updated = await Employee.findById(employee._id)
    .populate('department', 'name description')
    .populate('user', 'name email role isActive lastLoginAt');

  sendSuccess(res, 200, 'Employee updated successfully.', updated);
});

/**
 * @desc    Delete an employee record and detach department head references
 * @route   DELETE /api/v1/employees/:id
 * @access  HR
 */
export const deleteEmployee = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'employee ID');

  const employee = await Employee.findById(req.params.id);
  if (!employee) {
    throw new ApiError(404, 'Employee not found.');
  }

  // Detach if assigned as department head
  await Department.updateMany({ head: employee._id }, { $set: { head: null } });

  // Remove linked attendance & leave records cleanly to prevent orphaned references
  await Promise.all([
    LeaveRequest.deleteMany({ employee: employee._id }),
    Attendance.deleteMany({ employee: employee._id }),
  ]);

  // Deactivate linked login account instead of abruptly deleting auth audit history
  if (employee.user) {
    await User.findByIdAndUpdate(employee.user, { $set: { isActive: false } });
  }

  await employee.deleteOne();

  sendSuccess(res, 200, 'Employee deleted successfully.');
});

/**
 * @desc    Get signed-in employee's own profile
 * @route   GET /api/v1/employees/me
 * @access  Authenticated
 */
export const getMyProfile = asyncHandler(async (req, res) => {
  if (!req.employee) {
    throw new ApiError(404, 'No employee profile is linked to your account yet. Contact HR.');
  }

  const employee = await Employee.findById(req.employee._id)
    .populate('department', 'name description')
    .populate('user', 'name email role isActive lastLoginAt');

  sendSuccess(res, 200, 'Personal profile retrieved.', employee);
});

/**
 * @desc    Update permitted personal information (phone and address only)
 * @route   PATCH /api/v1/employees/me
 * @access  Authenticated (Employee)
 */
export const updateMyProfile = asyncHandler(async (req, res) => {
  if (!req.employee) {
    throw new ApiError(404, 'No employee profile is linked to your account yet. Contact HR.');
  }

  const employee = await Employee.findById(req.employee._id);
  if (!employee) {
    throw new ApiError(404, 'Employee profile not found.');
  }

  // Strictly allow-list self-editable fields (employees cannot change role, email, dept, status, joiningDate)
  if (req.body.phone !== undefined) {
    employee.phone = String(req.body.phone).trim();
  }
  if (req.body.address !== undefined) {
    employee.address = normalizeAddress(req.body.address);
  }

  await employee.save();

  const updated = await Employee.findById(employee._id)
    .populate('department', 'name description')
    .populate('user', 'name email role isActive lastLoginAt');

  sendSuccess(res, 200, 'Profile updated successfully.', updated);
});
