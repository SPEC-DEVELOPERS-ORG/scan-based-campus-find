// authService.js - register, login and the login cookie.
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import config from '../config/env.js';
import { conflict, unauthenticated, forbidden } from '../utils/ApiError.js';
import { setVerificationToken } from './verificationTokenService.js';

export const COOKIE_NAME = 'token';

// A fake hash. When the email does not exist we still compare against it,
// so "unknown email" and "wrong password" take the same time (no timing leak).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', config.bcryptRounds);

export function isEmailVerificationRequired(runtimeConfig = config) {
  const override = process.env.EMAIL_VERIFICATION_REQUIRED;
  return override === undefined ? runtimeConfig.emailVerificationRequired : override.trim().toLowerCase() !== 'false';
}

async function safelySendEmail(message, req, userId, sendEmail, logSecurityEvent) {
  try {
    await sendEmail(message);
  } catch {
    logSecurityEvent('email.delivery_failed', req, { userId: String(userId) });
  }
}

export async function registerUser({ universityEmail, password, displayName }, req, { userRepository, accountRiskUseCases, sendEmail, verificationEmail, logSecurityEvent }) {
  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  try {
    const emailVerificationRequired = isEmailVerificationRequired(config);
    const verifiedAt = emailVerificationRequired ? null : new Date();
    const user = userRepository.createUser({
      universityEmail,
      passwordHash,
      displayName,
      accountStatus: emailVerificationRequired ? 'PENDING_VERIFICATION' : 'ACTIVE',
      emailVerified: !emailVerificationRequired,
      verifiedAt,
      registrationIpHash: accountRiskUseCases.registrationIpHash(req?.ip),
    });
    if (emailVerificationRequired) {
      const token = setVerificationToken(user, 'VERIFY_EMAIL');
      await userRepository.saveUser(user);
      const link = `${config.frontendUrl}/verify-email?token=${encodeURIComponent(token)}`;
      await safelySendEmail({ to: user.universityEmail, ...verificationEmail(link) }, req, user._id, sendEmail, logSecurityEvent);
      return user;
    }
    await userRepository.saveUser(user);
    return user;
  } catch (err) {
    if (err.code === 11000) throw conflict('This email is already registered');
    throw err;
  }
}

export async function loginUser({ universityEmail, password }, req, { userRepository, logSecurityEvent }) {
  const user = await userRepository.findForLogin(universityEmail);
  const eligible = user && user.accountStatus !== 'DELETED' && user.passwordHash;
  const ok = await bcrypt.compare(password, eligible ? user.passwordHash : DUMMY_HASH);
  // One generic message for both cases (never say which part was wrong).
  if (!eligible || !ok) {
    logSecurityEvent('auth.login.failed', req, { reason: 'credentials' });
    throw unauthenticated('Invalid email or password');
  }
  if (user.accountStatus === 'PENDING_VERIFICATION') throw forbidden('Verify your email first. Check your university inbox.');
  if (user.accountStatus === 'PENDING_REVIEW') throw forbidden('Your account is waiting for review.');
  if (user.accountStatus === 'SUSPENDED') throw forbidden('This account is suspended');
  if (user.accountStatus !== 'ACTIVE') throw forbidden('This account is not active');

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
