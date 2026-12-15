// authService.js - register, login and the login cookie.
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import config from '../config/env.js';
import User from '../models/User.js';
import { conflict, unauthenticated, forbidden } from '../utils/ApiError.js';

export const COOKIE_NAME = 'token';

// A fake hash. When the email does not exist we still compare against it,
// so "unknown email" and "wrong password" take the same time (no timing leak).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', config.bcryptRounds);

export async function registerUser({ universityEmail, password, displayName }) {
  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  try {
    // role and accountStatus are NOT set here: the model defaults are used (STUDENT, ACTIVE).
    return await User.create({ universityEmail, passwordHash, displayName });
  } catch (err) {
    if (err.code === 11000) throw conflict('This email is already registered');
    throw err;
  }
}

export async function loginUser({ universityEmail, password }) {
  const user = await User.findOne({ universityEmail }).select('+passwordHash');
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  // One generic message for both cases (never say which part was wrong).
  if (!user || !ok) throw unauthenticated('Invalid email or password');
  if (user.accountStatus === 'SUSPENDED') throw forbidden('This account is suspended');
  return user;
}

export function createToken(user) {
  return jwt.sign({ role: user.role }, config.jwtSecret, {
    subject: String(user._id),
    expiresIn: config.tokenTtlSeconds,
  });
}

// Returns the user id (string) inside the token, or null if the token is invalid or expired.
export function readToken(token) {
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    return payload.sub || null;
  } catch {
    return null;
  }
}

// Cookie settings. httpOnly = JavaScript in the browser cannot read it (protects against XSS).
// NOTE (open decision): if the apps and the API end up on different domains in production,
// sameSite and secure must be reviewed (cross-site cookies need sameSite "none" + secure).
function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
    path: '/',
  };
}

export function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: config.tokenTtlSeconds * 1000 });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
}
