import User from '../models/User.js';
import Employee from '../models/Employee.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { signToken } from '../utils/tokenUtils.js';
import { EMAIL_REGEX, requireFields } from '../middleware/validateMiddleware.js';

/**
 * @desc    Register a new Employee user account.
 *          Public registration always assigns the "employee" role so callers
 *          cannot self-grant HR/Admin privileges. HR accounts are provisioned
 *          via the backend seed script or an existing HR administrator.
 * @route   POST /api/v1/auth/register
 * @access  Public
 */
export const register = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name', 'email', 'password']);

  const name = String(req.body.name).trim();
  const email = String(req.body.email).trim().toLowerCase();
  const password = String(req.body.password);

  if (name.length < 2) {
    throw new ApiError(400, 'Name must be at least 2 characters.');
  }
  if (!EMAIL_REGEX.test(email)) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }
  if (password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters.');
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await User.create({
    name,
    email,
    password,
    role: 'employee',
  });

  // Automatically link to an existing HR-created Employee record with matching email (if unlinked)
  const matchingEmployee = await Employee.findOne({ email, user: null });
  if (matchingEmployee) {
    matchingEmployee.user = user._id;
    await matchingEmployee.save();
  }

  const token = signToken(user);

  sendSuccess(res, 201, 'Account registered successfully.', {
    token,
    user: user.toJSON(),
    employee: matchingEmployee || null,
  });
});

/**
 * @desc    Authenticate user and issue JWT
 * @route   POST /api/v1/auth/login
 * @access  Public
 */
export const login = asyncHandler(async (req, res) => {
  requireFields(req.body, ['email', 'password']);

  const email = String(req.body.email).trim().toLowerCase();
  const password = String(req.body.password);

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact HR.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const employee = await Employee.findOne({ user: user._id }).populate(
    'department',
    'name description'
  );

  const token = signToken(user);

  sendSuccess(res, 200, 'Logged in successfully.', {
    token,
    user: user.toJSON(),
    employee: employee || null,
  });
});

/**
 * @desc    Logout current user (stateless JWT: instructs client to discard token)
 * @route   POST /api/v1/auth/logout
 * @access  Authenticated
 */
export const logout = asyncHandler(async (_req, res) => {
  sendSuccess(res, 200, 'Logged out successfully.');
});

/**
 * @desc    Get current authenticated user and linked employee profile
 * @route   GET /api/v1/auth/me
 * @access  Authenticated
 */
export const getMe = asyncHandler(async (req, res) => {
  const employee = await Employee.findOne({ user: req.user._id }).populate(
    'department',
    'name description'
  );

  sendSuccess(res, 200, 'User profile retrieved.', {
    user: req.user.toJSON(),
    employee: employee || null,
  });
});
