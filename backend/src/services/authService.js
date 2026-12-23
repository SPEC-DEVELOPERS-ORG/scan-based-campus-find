// authService.js - register, login and the login cookie.
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import config from '../config/env.js';
import User from '../models/User.js';
import { conflict, unauthenticated, forbidden, mfaInvalid, mfaRequired } from '../utils/ApiError.js';
import { decryptSecret, recoveryHashMatches, consumeTotp } from './mfaService.js';
import { logSecurityEvent } from './securityLogService.js';
import { sendEmail, verificationEmail } from './emailService.js';
import { setVerificationToken } from './verificationTokenService.js';
import { registrationIpHash } from './accountRiskService.js';

export const COOKIE_NAME = 'token';

// A fake hash. When the email does not exist we still compare against it,
// so "unknown email" and "wrong password" take the same time (no timing leak).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', config.bcryptRounds);

export function isEmailVerificationRequired() {
  const override = process.env.EMAIL_VERIFICATION_REQUIRED;
  return override === undefined ? config.emailVerificationRequired : override.trim().toLowerCase() !== 'false';
}

async function safelySendEmail(message, req, userId) {
  try {
    await sendEmail(message);
  } catch {
    logSecurityEvent('email.delivery_failed', req, { userId: String(userId) });
  }
}

export async function registerUser({ universityEmail, password, displayName }, req) {
  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  try {
    const emailVerificationRequired = isEmailVerificationRequired();
    const verifiedAt = emailVerificationRequired ? null : new Date();
    const user = new User({
      universityEmail,
      passwordHash,
      displayName,
      accountStatus: emailVerificationRequired ? 'PENDING_VERIFICATION' : 'ACTIVE',
      emailVerified: !emailVerificationRequired,
      verifiedAt,
      registrationIpHash: registrationIpHash(req?.ip),
    });
    if (emailVerificationRequired) {
      const token = setVerificationToken(user, 'VERIFY_EMAIL');
      await user.save();
      const link = `${config.frontendUrl}/verify-email?token=${encodeURIComponent(token)}`;
      await safelySendEmail({ to: user.universityEmail, ...verificationEmail(link) }, req, user._id);
      return user;
    }
    await user.save();
    return user;
  } catch (err) {
    if (err.code === 11000) throw conflict('This email is already registered');
    throw err;
  }
}

export async function loginUser({ universityEmail, password, mfaCode, recoveryCode }, req) {
  const user = await User.findOne({ universityEmail }).select('+passwordHash +mfaSecretEncrypted +mfaRecoveryCodeHashes +mfaLastAcceptedTimeStep');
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

  if (user.mfaEnabled) {
    if (!mfaCode && !recoveryCode) {
      logSecurityEvent('auth.mfa.challenge', req, { userId: String(user._id) });
      throw mfaRequired();
    }

    let valid = false;
    if (mfaCode) {
      try {
        valid = await consumeTotp(user, decryptSecret(user.mfaSecretEncrypted), mfaCode);
      } catch {
        valid = false;
      }
    } else {
      const matchedHash = user.mfaRecoveryCodeHashes.find((hash) => recoveryHashMatches(recoveryCode, hash));
      if (matchedHash) {
        const consumed = await User.updateOne(
          { _id: user._id, mfaRecoveryCodeHashes: matchedHash },
          { $pull: { mfaRecoveryCodeHashes: matchedHash } }
        );
        valid = consumed.modifiedCount === 1;
      }
    }

    if (!valid) {
      logSecurityEvent('auth.mfa.failed', req, { userId: String(user._id) });
      throw mfaInvalid();
    }
  }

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
