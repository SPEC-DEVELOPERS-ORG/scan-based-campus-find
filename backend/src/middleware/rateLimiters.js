// rateLimiters.js - stricter limits for sensitive routes.
import { rateLimit } from 'express-rate-limit';
import config from '../config/env.js';
import { tooManyRequests } from '../utils/ApiError.js';

// register and login: 10 requests per 15 minutes per IP (off during tests)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.isTest,
  handler: (req, res, next) => next(tooManyRequests('Too many attempts, please try again in 15 minutes')),
});
