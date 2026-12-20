import User from '../models/User.js';
import Employee from '../models/Employee.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { verifyToken } from '../utils/tokenUtils.js';

/**
 * Extracts Bearer token from Authorization header, verifies it,
 * confirms the user still exists and is active, and attaches req.user
 * (plus req.employeeId if a linked Employee profile exists).
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, 'Authentication token is missing.');
  }

  const decoded = verifyToken(token);
  const user = await User.findById(decoded.sub);

  if (!user) {
    throw new ApiError(401, 'The account associated with this token no longer exists.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact HR.');
  }

  req.user = user;

  // Attach linked Employee record if available so employee routes stay clean
  const employee = await Employee.findOne({ user: user._id }).select('_id department status');
  req.employee = employee || null;

  next();
});

/**
 * Role-based authorization middleware.
 * Example: authorize('hr') or authorize('hr', 'employee')
 */
export const authorize = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new ApiError(403, 'Access denied. You do not have permission to perform this action.')
    );
  }

  return next();
};

/**
 * Ensures an authenticated user has a linked Employee profile before accessing
 * self-service endpoints like leave applications or attendance check-ins.
 */
export const requireEmployeeProfile = (req, _res, next) => {
  if (!req.employee) {
    return next(
      new ApiError(
        404,
        'No employee profile is linked to your account yet. Please contact HR.'
      )
    );
  }
  return next();
};
