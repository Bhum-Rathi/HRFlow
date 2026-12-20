import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

export const assertObjectId = (id, label = 'ID') => {
  if (!isValidObjectId(id)) {
    throw new ApiError(400, `Invalid ${label}.`);
  }
};

export const requireFields = (body, fields) => {
  const missing = fields.filter((field) => {
    const val = body?.[field];
    return val === undefined || val === null || (typeof val === 'string' && val.trim() === '');
  });

  if (missing.length > 0) {
    throw new ApiError(
      400,
      `Missing required field(s): ${missing.join(', ')}.`,
      missing.map((field) => ({ field, message: `${field} is required.` }))
    );
  }
};

/**
 * Escapes user-provided strings before using them inside MongoDB $regex queries
 * to avoid ReDoS and regex syntax errors.
 */
export const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
