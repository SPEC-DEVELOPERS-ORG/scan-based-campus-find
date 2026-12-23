import config from '../config/env.js';
import { forbidden } from '../utils/ApiError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Browser-generated state changes must originate from an approved app origin or this API itself.
// SameSite=Lax remains a second layer; CORS alone is not the CSRF check.
export function csrfOriginGuard(req, res, next) {
  if (config.isTest) return next();
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get('Origin');
  if (!origin) {
    // Non-browser requests without ambient cookie auth may still use the JSON API.
    if (req.cookies?.token) return next(forbidden('Origin header is required for cookie-authenticated changes'));
    return next();
  }

  const apiOrigin = `${req.protocol}://${req.get('host')}`;
  if (origin !== apiOrigin && !config.corsOrigins.includes(origin)) {
    return next(forbidden('Request origin is not allowed'));
  }
  return next();
}
