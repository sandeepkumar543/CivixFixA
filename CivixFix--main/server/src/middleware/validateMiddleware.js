import { ApiError } from '../utils/apiError.js';

export const validate = (schema) => (req, res, next) => {
  try {
    schema.parse(req.body);
    next();
  } catch (err) {
    const errorMessages = err.errors ? err.errors.map((e) => `${e.path.join('.')}: ${e.message}`) : [err.message];
    next(new ApiError(400, 'Validation Error', errorMessages));
  }
};
