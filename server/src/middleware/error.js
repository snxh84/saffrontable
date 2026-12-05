import { ApiError } from '../utils/ApiError.js';

export const notFound = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

/* eslint-disable no-unused-vars */
export const errorHandler = (err, _req, res, _next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Something went wrong on our side.';
  let errors = err.errors;

  // Mongoose validation errors → 400 with field messages
  if (err.name === 'ValidationError') {
    status = 400;
    errors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    message = 'Please check the highlighted fields.';
  }

  // Duplicate key (e.g. unique email / coupon code)
  if (err.code === 11000) {
    status = 409;
    const key = Object.keys(err.keyValue || {})[0] || 'field';
    message = `That ${key} is already taken.`;
  }

  // Bad ObjectId
  if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid identifier supplied.';
  }

  if (status >= 500) {
    console.error('✗ [500]', err);
    message = process.env.NODE_ENV === 'production' ? 'Internal server error.' : message;
  }

  res.status(status).json({ success: false, message, ...(errors ? { errors } : {}) });
};
