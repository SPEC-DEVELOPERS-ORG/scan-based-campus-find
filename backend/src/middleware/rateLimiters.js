// rateLimiters.js - stricter limits for sensitive routes.
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { createHash } from 'node:crypto';
import config from '../config/env.js';
import { tooManyRequests } from '../utils/ApiError.js';
import { logSecurityEvent } from '../services/securityLogService.js';

// Register and login have a generous IP ceiling for shared campus networks.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.isTest,
  handler: (req, res, next) => {
    logSecurityEvent('auth.rate_limited.ip', req, { route: req.path });
    next(tooManyRequests('Too many sign-in requests from this network. Please try again in 15 minutes'));
  },
});

// Also cap attempts per email, so the higher shared-IP ceiling does not remove
// protection against repeated password guesses. Hash the email before using it as a store key.
export const accountAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator(req) {
    const email = String(req.body?.universityEmail || '').trim().toLowerCase().slice(0, 254);
    if (!email) return `ip:${ipKeyGenerator(req.ip)}`;
    const emailHash = createHash('sha256').update(email).digest('hex');
    return `email:${emailHash}`;
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.isTest,
  handler: (req, res, next) => {
    logSecurityEvent('auth.rate_limited.account', req, { route: req.path });
    next(tooManyRequests('Too many attempts for this email. Please try again in 15 minutes'));
  },
});

export const resendVerificationIpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.isTest && process.env.ENABLE_RATE_LIMIT_TESTS !== 'true',
  handler: (req, res, next) => {
    logSecurityEvent('auth.verification_resend_limited.ip', req, { route: req.path });
    next(tooManyRequests('Too many requests. Please try again later.'));
  },
});

export const resendVerificationAccountLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  keyGenerator(req) {
    const email = String(req.body?.universityEmail || '').trim().toLowerCase().slice(0, 254);
    return `email:${createHash('sha256').update(email).digest('hex')}`;
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.isTest && process.env.ENABLE_RATE_LIMIT_TESTS !== 'true',
  handler: (req, res, next) => {
    logSecurityEvent('auth.verification_resend_limited.account', req, { route: req.path });
    next(tooManyRequests('Too many requests. Please try again later.'));
  },
});
