import { ApiError } from '../utils/apiError.js';

export const errorHandler = (err, req, res, next) => {
  console.error('[Error Middleware]:', err);
  let error = err;

  // Handle Mongoose CastError (invalid ObjectId)
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    error = new ApiError(400, `Invalid ID format for parameter: ${err.path}`);
  }
  // Handle Mongoose Duplicate Key Error (E11000)
  else if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    error = new ApiError(409, `A record with this ${field} already exists.`);
  }
  // Handle Mongoose Validation Error
  else if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    error = new ApiError(400, messages.join(', ') || 'Validation error');
  }
  // General unhandled errors
  else if (!(error instanceof ApiError)) {
    const statusCode = error.statusCode || 500;
    const message = process.env.NODE_ENV === 'production' && statusCode === 500
      ? 'An unexpected error occurred. Please try again later.'
      : error.message || 'Internal Server Error';
    error = new ApiError(statusCode, message, error.errors || []);
  }

  const isDev = process.env.NODE_ENV === 'development';

  const response = {
    success: false,
    statusCode: error.statusCode || 500,
    message: error.message || 'An error occurred',
    errors: error.errors || [],
    ...(isDev && { stack: err.stack })
  };

  return res.status(error.statusCode || 500).json(response);
};
