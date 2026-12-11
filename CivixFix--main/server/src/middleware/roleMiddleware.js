import { ApiError } from '../utils/apiError.js';

export const requireRole = (...roles) => {
  const allowedLower = roles.map((r) => String(r).toLowerCase());

  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'User identity not authenticated'));
    }

    const userRoleLower = String(req.user.role || '').toLowerCase();

    if (!allowedLower.includes(userRoleLower)) {
      return next(
        new ApiError(
          403,
          `Access denied: Role '${req.user.role}' is not authorized to perform this action.`
        )
      );
    }
    next();
  };
};

export const authorizeRoles = requireRole;
export const authorize = requireRole;
