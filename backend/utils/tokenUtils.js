import jwt from 'jsonwebtoken';
import env from '../config/env.js';

/**
 * Signs a JWT containing the minimal claims required for stateless authentication.
 */
export const signToken = (user) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    }
  );

/**
 * Verifies a JWT string and returns the decoded payload.
 * Throws JsonWebTokenError or TokenExpiredError if invalid.
 */
export const verifyToken = (token) => jwt.verify(token, env.jwtSecret);
