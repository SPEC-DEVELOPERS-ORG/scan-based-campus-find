import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import config from '../config/env.js';
import User, { toSafeUser } from '../models/User.js';
import { badRequest, conflict } from '../utils/ApiError.js';
import { logSecurityEvent } from './securityLogService.js';
import { logAdminAction } from './auditService.js';
import { sendEmail, accountApprovedEmail, setPasswordEmail, verificationEmail } from './emailService.js';
import { setVerificationToken, consumeVerificationToken } from './verificationTokenService.js';
import { assessAccountRisk, countRecentRegistrationsFromIp, isLowRiskApproval, registrationIpHash } from './accountRiskService.js';

let riskAssessor = assessAccountRisk;
export const setRiskAssessorForTests = (assessor) => { riskAssessor = assessor || assessAccountRisk; };

const invalidToken = () => badRequest('This link is invalid, expired, or already used. Request a new link and try again.');

async function sendSafely(message, req, userId) {
  try { await sendEmail(message); }
  catch { logSecurityEvent('email.delivery_failed', req, { userId: String(userId) }); }
}

export async function resendVerificationEmail(universityEmail, req) {
  const user = await User.findOne({ universityEmail });
  if (!user || user.accountStatus !== 'PENDING_VERIFICATION') return;
  const token = setVerificationToken(user, 'VERIFY_EMAIL');
  await user.save();
  const link = `${config.frontendUrl}/verify-email?token=${encodeURIComponent(token)}`;
  await sendSafely({ to: user.universityEmail, ...verificationEmail(link) }, req, user._id);
}

export async function verifyEmail(token, req) {
  const user = await consumeVerificationToken(token, 'VERIFY_EMAIL', '+registrationIpHash');
  if (!user || user.accountStatus !== 'PENDING_VERIFICATION') throw invalidToken();

  const now = new Date();
  const recentAccounts = user.registrationIpHash
    ? await countRecentRegistrationsFromIp(user.registrationIpHash, now)
    : 1;
  let risk;
  try {
    risk = await riskAssessor({
      universityEmail: user.universityEmail,
      displayName: user.displayName,
      accountsFromIp24h: recentAccounts,
    });
  } catch {
    risk = { riskScore: 100, recommendation: 'REVIEW', reasons: ['AI risk check unavailable'] };
  }

  const approved = isLowRiskApproval(risk);
  const accountStatus = approved ? 'ACTIVE' : 'PENDING_REVIEW';
  await logAdminAction({
    action: approved ? 'USER_AUTO_VERIFIED' : 'USER_SENT_TO_REVIEW',
    targetType: 'User',
    targetId: user._id,
    meta: { aiScore: risk.riskScore, reasons: risk.reasons },
  });
  const updated = await User.updateOne(
    { _id: user._id, accountStatus: 'PENDING_VERIFICATION' },
    { $set: { emailVerified: true, verifiedAt: now, accountStatus } }
  );
  if (updated.modifiedCount !== 1) throw conflict('Account status changed during verification. Contact an administrator.');
  user.emailVerified = true;
  user.verifiedAt = now;
  user.accountStatus = accountStatus;
  if (approved) {
    const link = `${config.frontendUrl}/login`;
    await sendSafely({ to: user.universityEmail, ...accountApprovedEmail(link) }, req, user._id);
  }
  return { status: user.accountStatus };
}

export async function createAdminStudent({ universityEmail, displayName }, admin, req) {
  const randomPasswordHash = await bcrypt.hash(randomBytes(32).toString('hex'), config.bcryptRounds);
  const user = new User({
    universityEmail,
    displayName,
    passwordHash: randomPasswordHash,
    passwordSet: false,
    role: 'STUDENT',
    accountStatus: 'ACTIVE',
    emailVerified: true,
    verifiedAt: new Date(),
    registrationIpHash: registrationIpHash(req?.ip),
  });
  const token = setVerificationToken(user, 'SET_PASSWORD');
  try { await user.save(); }
  catch (error) {
    if (error.code === 11000) {
      throw conflict('This email is already registered');
    }
    throw error;
  }
  await logAdminAction({ adminId: admin._id, action: 'USER_CREATED_BY_ADMIN', targetType: 'User', targetId: user._id });
  const link = `${config.frontendUrl}/set-password?token=${encodeURIComponent(token)}`;
  await sendSafely({ to: user.universityEmail, ...setPasswordEmail(link) }, req, user._id);
  return toSafeUser(user);
}

export async function reissuePasswordSetup(userId, admin, req) {
  const user = await User.findOne({ _id: userId, role: 'STUDENT', accountStatus: 'ACTIVE', passwordSet: false })
    .select('+verificationTokenHash +verificationTokenExpiresAt +verificationPurpose');
  if (!user) throw badRequest('This account is not eligible for a password setup invite');
  const token = setVerificationToken(user, 'SET_PASSWORD');
  await user.save();
  await logAdminAction({ adminId: admin._id, action: 'USER_PASSWORD_INVITE_REISSUED', targetType: 'User', targetId: user._id });
  const link = `${config.frontendUrl}/set-password?token=${encodeURIComponent(token)}`;
  await sendSafely({ to: user.universityEmail, ...setPasswordEmail(link) }, req, user._id);
}

export async function setPasswordWithToken(token, password) {
  const user = await consumeVerificationToken(token, 'SET_PASSWORD', '+passwordHash');
  if (!user || user.accountStatus !== 'ACTIVE' || !user.emailVerified) throw badRequest('This link is invalid, expired, or already used.');
  user.passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  user.passwordSet = true;
  await user.save();
  return toSafeUser(user);
}
