import jwt from 'jsonwebtoken';

import { createError } from '../utils/httpError.js';
import { logError, logInfo } from '../utils/logger.js';

export function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : null;

    if (!token) {
      throw createError({
        code: 'AUTH_MISSING_TOKEN',
        status: 401,
        message: 'Missing Authorization bearer token',
        publicMessage: 'Authentication required.',
      });
    }

    if (!process.env.JWT_SECRET) {
      throw createError({
        code: 'AUTH_CONFIG_ERROR',
        status: 500,
        message: 'Server auth not configured (missing JWT_SECRET)',
        publicMessage: 'Authentication is temporarily unavailable.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    logInfo('authMiddleware', 'Auth OK', {
      userId: decoded.userId,
      path: req.originalUrl,
      method: req.method,
    });
    next();
  } catch (error) {
    if (error?.name === 'JsonWebTokenError' || error?.name === 'TokenExpiredError') {
      const err = createError({
          code: 'AUTH_INVALID_TOKEN',
          status: 401,
          message: 'Invalid or expired token',
          publicMessage: 'Your session has expired, please log in again.',
        });
      logError('authMiddleware', err, { path: req.originalUrl, method: req.method });
      next(err);
      return;
    }
    logError('authMiddleware', error, { path: req.originalUrl, method: req.method });
    next(error);
  }
}


