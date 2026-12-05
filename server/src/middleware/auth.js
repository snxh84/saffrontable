import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

const extractToken = (req) => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  if (req.cookies?.token) return req.cookies.token;
  return null;
};

/** Requires a valid JWT and attaches `req.user`. */
export const protect = async (req, _res, next) => {
  try {
    const token = extractToken(req);
    if (!token) throw new ApiError(401, 'Not authenticated. Please login.');

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET || 'saffron_dev_secret');
    } catch {
      throw new ApiError(401, 'Session expired. Please login again.');
    }

    const user = await User.findById(payload.id);
    if (!user) throw new ApiError(401, 'Account no longer exists.');
    if (user.isBlocked) throw new ApiError(403, 'Your account has been suspended. Contact support.');

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

/** Attaches `req.user` when a valid token exists, but never rejects. */
export const optionalAuth = async (req, _res, next) => {
  try {
    const token = extractToken(req);
    if (token) {
      const payload = jwt.verify(token, process.env.JWT_SECRET || 'saffron_dev_secret');
      const user = await User.findById(payload.id);
      if (user && !user.isBlocked) req.user = user;
    }
  } catch {
    /* ignore invalid tokens on optional routes */
  }
  next();
};

/** Role-based authorization: authorize('admin') */
export const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user) return next(new ApiError(401, 'Not authenticated.'));
    if (!roles.includes(req.user.role)) return next(new ApiError(403, 'You do not have permission to do that.'));
    next();
  };

export const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET || 'saffron_dev_secret', {
    expiresIn: process.env.JWT_EXPIRES || '7d',
  });
