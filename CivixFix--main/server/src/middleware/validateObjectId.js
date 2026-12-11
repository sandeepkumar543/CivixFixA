import mongoose from 'mongoose';
import { ApiError } from '../utils/apiError.js';

export const validateObjectId = (paramName = 'id') => {
  return (req, res, next) => {
    const id = req.params[paramName];
    if (id && !mongoose.Types.ObjectId.isValid(id)) {
      throw new ApiError(400, `Invalid resource ID format: ${id}`);
    }
    next();
  };
};
