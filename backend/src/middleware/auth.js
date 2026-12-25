// auth.js - who is calling? Reads the login cookie and puts the user in req.user.
import User from '../models/User.js';
import { COOKIE_NAME, readToken, clearAuthCookie } from '../services/authService.js';
import { unauthenticated, forbidden } from '../utils/ApiError.js';

// Finds the user for the cookie, or returns null when there is no valid login.
async function loadUserFromCookie(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  const userId = readToken(token);
  if (!userId) return null;
  // Loaded from the database on EVERY request, so a suspended user is blocked immediately.
  return User.findById(userId);
}
// Use on routes that need a signed-in, ACTIVE user.
export async function requireAuth(req, res, next) {
  try {
    const user = await loadUserFromCookie(req);
    if (!user) throw unauthenticated();
    if (user.accountStatus !== 'ACTIVE') throw forbidden('This account is not active');
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

// Logout still requires a valid active session, but a rejected logout should
// clear the browser's stale cookie. Only auth failures clear it; DB errors pass through.
export function requireAuthForLogout(req, res, next) {
  return requireAuth(req, res, (error) => {
    if (error?.statusCode === 401 || error?.statusCode === 403) clearAuthCookie(res);
    next(error);
  });
}

// Use on public routes that show more to signed-in users. Never fails: no login = no req.user.
export async function optionalAuth(req, res, next) {
  try {
    const user = await loadUserFromCookie(req);
    if (user && user.accountStatus === 'ACTIVE') req.user = user;
  } catch {
    // ignore: the visitor is treated as not signed in
  }
  next();
}

// Use AFTER requireAuth: requireRole('ADMIN')
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(unauthenticated());
    if (!roles.includes(req.user.role)) return next(forbidden());
    return next();
  };
}
