import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const protect = asyncHandler(async (req, res, next) => {
  let token = null;

  // 1. Check HTTP-Only Cookie
  if (req.cookies && req.cookies.civicfix_token) {
    token = req.cookies.civicfix_token;
  }
  // 2. Fallback to Authorization Header
  else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw new ApiError(401, 'Authentication token required');
  }

  try {
    const secret = process.env.JWT_SECRET || 'civicfix_super_secret_jwt_key_2026_production_grade';
    const decoded = jwt.verify(token, secret);

    const userId = decoded.userId || decoded.id;
    const user = await User.findById(userId).select('-password');

    if (!user) {
      throw new ApiError(401, 'User associated with token no longer exists');
    }

    if (!user.isActive) {
      throw new ApiError(401, 'Account is deactivated. Please contact support.');
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(401, 'Invalid or expired authentication token');
  }
});

export { requireRole, authorize } from './roleMiddleware.js';
