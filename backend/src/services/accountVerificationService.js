import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import { toSafeUser } from '../models/User.js';
import { badRequest, conflict } from '../utils/ApiError.js';
import { setVerificationToken } from './verificationTokenService.js';
let riskAssessor;
export const setRiskAssessorForTests = (assessor) => { riskAssessor = assessor || undefined; };

const invalidToken = () => badRequest('This link is invalid, expired, or already used. Request a new link and try again.');

async function sendSafely(message, req, userId, sendEmail, logSecurityEvent) {
  try { await sendEmail(message); }
  catch { logSecurityEvent('email.delivery_failed', req, { userId: String(userId) }); }
}

export async function resendVerificationEmail(universityEmail, req, { userRepository, config, sendEmail, verificationEmail, logSecurityEvent }) {
  const user = await userRepository.findByEmail(universityEmail);
  if (!user || user.accountStatus !== 'PENDING_VERIFICATION') return;
  const token = setVerificationToken(user, 'VERIFY_EMAIL');
  await userRepository.saveUser(user);
  const link = `${config.frontendUrl}/verify-email?token=${encodeURIComponent(token)}`;
  await sendSafely({ to: user.universityEmail, ...verificationEmail(link) }, req, user._id, sendEmail, logSecurityEvent);
}

export async function verifyEmail(token, req, { verificationUseCases, accountRiskUseCases, userRepository, auditUseCases, config, sendEmail, accountApprovedEmail, logSecurityEvent }) {
  const user = await verificationUseCases.consumeVerificationToken(token, 'VERIFY_EMAIL', '+registrationIpHash');
  if (!user || user.accountStatus !== 'PENDING_VERIFICATION') throw invalidToken();

  const now = new Date();
  const recentAccounts = user.registrationIpHash
    ? await accountRiskUseCases.countRecentRegistrationsFromIp(user.registrationIpHash, now)
    : 1;
  let risk;
  try {
    risk = await (riskAssessor || accountRiskUseCases.assessAccountRisk)({
      universityEmail: user.universityEmail,
      displayName: user.displayName,
      accountsFromIp24h: recentAccounts,
    });
  } catch {
    risk = { riskScore: 100, recommendation: 'REVIEW', reasons: ['AI risk check unavailable'] };
  }

  const approved = accountRiskUseCases.isLowRiskApproval(risk);
  const accountStatus = approved ? 'ACTIVE' : 'PENDING_REVIEW';
  await auditUseCases.logAdminAction({
    action: approved ? 'USER_AUTO_VERIFIED' : 'USER_SENT_TO_REVIEW',
    targetType: 'User',
    targetId: user._id,
    meta: { aiScore: risk.riskScore, reasons: risk.reasons },
  });
  const updated = await userRepository.approveVerifiedUser(user._id, { emailVerified: true, verifiedAt: now, accountStatus });
  if (updated.modifiedCount !== 1) throw conflict('Account status changed during verification. Contact an administrator.');
  user.emailVerified = true;
  user.verifiedAt = now;
  user.accountStatus = accountStatus;
  if (approved) {
    const link = `${config.frontendUrl}/login`;
    await sendSafely({ to: user.universityEmail, ...accountApprovedEmail(link) }, req, user._id, sendEmail, logSecurityEvent);
  }
  return { status: user.accountStatus };
}

export async function createAdminStudent({ universityEmail, displayName }, admin, req, { userRepository, config, accountRiskUseCases, sendEmail, setPasswordEmail, auditUseCases, logSecurityEvent }) {
  const randomPasswordHash = await bcrypt.hash(randomBytes(32).toString('hex'), config.bcryptRounds);
  const user = userRepository.createUser({
    universityEmail,
    displayName,
    passwordHash: randomPasswordHash,
    passwordSet: false,
    role: 'STUDENT',
    accountStatus: 'ACTIVE',
    emailVerified: true,
    verifiedAt: new Date(),
    registrationIpHash: accountRiskUseCases.registrationIpHash(req?.ip),
  });
  const token = setVerificationToken(user, 'SET_PASSWORD');
  try { await userRepository.saveUser(user); }
  catch (error) {
    if (error.code === 11000) {
      throw conflict('This email is already registered');
    }
    throw error;
  }
  await auditUseCases.logAdminAction({ adminId: admin._id, action: 'USER_CREATED_BY_ADMIN', targetType: 'User', targetId: user._id });
  const link = `${config.frontendUrl}/set-password?token=${encodeURIComponent(token)}`;
  await sendSafely({ to: user.universityEmail, ...setPasswordEmail(link) }, req, user._id, sendEmail, logSecurityEvent);
  return toSafeUser(user);
}

export async function reissuePasswordSetup(userId, admin, req, { userRepository, config, sendEmail, setPasswordEmail, auditUseCases, logSecurityEvent }) {
  const user = await userRepository.findForPasswordInvite(userId);
  if (!user) throw badRequest('This account is not eligible for a password setup invite');
  const token = setVerificationToken(user, 'SET_PASSWORD');
  await userRepository.saveUser(user);
  await auditUseCases.logAdminAction({ adminId: admin._id, action: 'USER_PASSWORD_INVITE_REISSUED', targetType: 'User', targetId: user._id });
  const link = `${config.frontendUrl}/set-password?token=${encodeURIComponent(token)}`;
  await sendSafely({ to: user.universityEmail, ...setPasswordEmail(link) }, req, user._id, sendEmail, logSecurityEvent);
}

export async function setPasswordWithToken(token, password, { verificationUseCases, userRepository, config }) {
  const user = await verificationUseCases.consumeVerificationToken(token, 'SET_PASSWORD', '+passwordHash');
  if (!user || user.accountStatus !== 'ACTIVE' || !user.emailVerified) throw badRequest('This link is invalid, expired, or already used.');
  user.passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  user.passwordSet = true;
  await userRepository.saveUser(user);
  return toSafeUser(user);
}
