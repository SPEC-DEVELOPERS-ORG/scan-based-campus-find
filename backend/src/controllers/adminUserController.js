// adminUserController.js - administrator user lifecycle and review queue.
import User, { toSafeUser } from '../models/User.js';
import Claim, { ACTIVE_CLAIM_STATUSES } from '../models/Claim.js';
import ItemReport from '../models/ItemReport.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound, conflict } from '../utils/ApiError.js';
import { logAdminAction } from '../services/auditService.js';
import { createAdminStudent, reissuePasswordSetup } from '../services/accountVerificationService.js';
import { sendEmail, accountApprovedEmail } from '../services/emailService.js';
import { logSecurityEvent } from '../services/securityLogService.js';
import { skipFor, metaFor } from '../utils/pagination.js';
import { withdrawClaim } from '../services/claimService.js';
import { closeOpenReportsForDeletedUser } from '../services/itemService.js';
import config from '../config/env.js';
import { withLifecycleGuard } from '../services/lifecycleGuard.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listUsers = asyncHandler(async (req, res) => {
  const { q, status, role, ...pagination } = req.valid.query;
  const filter = {};
  if (status) filter.accountStatus = status;
  if (role) filter.role = role;
  if (q) {
    const safe = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ universityEmail: safe }, { displayName: safe }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skipFor(pagination)).limit(pagination.limit),
    User.countDocuments(filter),
  ]);
  res.status(200).json({ data: users.map(toSafeUser), meta: metaFor(pagination, total) });
});

export const createUser = asyncHandler(async (req, res) => {
  const user = await createAdminStudent(req.valid.body, req.user, req);
  res.status(201).json({ data: user });
});

export const reissueInvite = asyncHandler(async (req, res) => {
  await reissuePasswordSetup(req.params.id, req.user, req);
  res.status(200).json({ data: { message: 'If this account is eligible, a password setup email was sent.' } });
});

export const resetUserMfa = asyncHandler(async (req, res) => {
  const target = await User.findOne({ _id: req.params.id, role: 'STUDENT', accountStatus: { $ne: 'DELETED' } })
    .select('+mfaSecretEncrypted +mfaPendingSecretEncrypted +mfaPendingExpiresAt +mfaRecoveryCodeHashes');
  if (!target) throw notFound('Student account not found');
  await logAdminAction({ adminId: req.user._id, action: 'USER_MFA_RESET', targetType: 'User', targetId: target._id });
  target.mfaEnabled = false;
  target.mfaSecretEncrypted = undefined;
  target.mfaPendingSecretEncrypted = undefined;
  target.mfaPendingExpiresAt = undefined;
  target.mfaRecoveryCodeHashes = [];
  target.mfaLastAcceptedTimeStep = undefined;
  await target.save();
  logSecurityEvent('auth.mfa.admin_reset', req, { userId: String(target._id) });
  res.status(200).json({ data: { mfaEnabled: false } });
});

export async function ensureNotLastActiveAdmin(target) {
  if (target.role !== 'ADMIN' || target.accountStatus !== 'ACTIVE') return;
  const activeAdmins = await User.countDocuments({ role: 'ADMIN', accountStatus: 'ACTIVE' });
  if (activeAdmins <= 1) throw conflict('The last active administrator cannot be deleted');
}

const updateUserStatusLocked = async (req, res) => {
  const { accountStatus } = req.valid.body;
  const target = await User.findById(req.params.id);
  if (!target || target.accountStatus === 'DELETED') throw notFound('User not found');

  if (String(req.user._id) === String(target._id)) {
    throw conflict('You cannot change the status of your own account');
  }

  const previousStatus = target.accountStatus;
  target.accountStatus = accountStatus;

  const approved = previousStatus === 'PENDING_REVIEW' && accountStatus === 'ACTIVE';
  await logAdminAction({
    adminId: req.user._id,
    action: approved ? 'USER_ACCOUNT_APPROVED' : 'USER_STATUS_CHANGED',
    targetType: 'User',
    targetId: target._id,
    meta: { from: previousStatus, to: accountStatus },
  });
  await target.save();
  if (approved) {
    try {
      await sendEmail({ to: target.universityEmail, ...accountApprovedEmail(`${config.frontendUrl}/login`) });
    } catch {
      logSecurityEvent('email.delivery_failed', req, { userId: String(target._id) });
    }
  }

  res.status(200).json({ data: toSafeUser(target) });
};
export const updateUserStatus = asyncHandler((req, res) => withLifecycleGuard(() => updateUserStatusLocked(req, res)));

const deleteUserLocked = async (req, res) => {
  const target = await User.findById(req.params.id).select(
    '+passwordHash +verificationTokenHash +verificationTokenExpiresAt +verificationPurpose +registrationIpHash +mfaSecretEncrypted +mfaPendingSecretEncrypted +mfaPendingExpiresAt +mfaRecoveryCodeHashes +mfaLastAcceptedTimeStep'
  );
  if (!target || target.accountStatus === 'DELETED') throw notFound('User not found');
  if (String(req.user._id) === String(target._id)) throw conflict('You cannot delete your own account');

  await ensureNotLastActiveAdmin(target);

  const targetItems = await ItemReport.find({ reporter: target._id }).select('_id');
  const targetItemIds = targetItems.map((item) => item._id);
  const unresolvedApprovedClaim = await Claim.exists({
    status: 'APPROVED',
    $or: [
      { claimant: target._id },
      ...(targetItemIds.length ? [{ itemReport: { $in: targetItemIds } }] : []),
    ],
  });
  if (unresolvedApprovedClaim) {
    throw conflict('Resolve the approved claim before deleting this account');
  }

  const priorWithdrawn = await Claim.find({ claimant: target._id, status: 'WITHDRAWN' }).select('itemReport');
  const activeClaims = await Claim.find({ claimant: target._id, status: { $in: ACTIVE_CLAIM_STATUSES } }).select('_id itemReport');
  for (const claim of activeClaims) await withdrawClaim(target, claim._id);
  for (const claim of priorWithdrawn) {
    const openClaims = await Claim.exists({ itemReport: claim.itemReport, status: { $in: ACTIVE_CLAIM_STATUSES } });
    if (!openClaims) await ItemReport.updateOne({ _id: claim.itemReport, status: 'CLAIM_PENDING' }, { status: 'OPEN' });
  }
  await closeOpenReportsForDeletedUser(target._id);

  const deletedId = String(target._id);
  target.universityEmail = `deleted-${deletedId}@deleted.invalid`;
  target.displayName = 'Deleted user';
  target.accountStatus = 'DELETED';
  target.emailVerified = false;
  target.verifiedAt = null;
  target.passwordHash = undefined;
  target.verificationTokenHash = undefined;
  target.verificationTokenExpiresAt = undefined;
  target.verificationPurpose = undefined;
  target.registrationIpHash = undefined;
  target.mfaEnabled = false;
  target.mfaSecretEncrypted = undefined;
  target.mfaPendingSecretEncrypted = undefined;
  target.mfaPendingExpiresAt = undefined;
  target.mfaRecoveryCodeHashes = [];
  target.mfaLastAcceptedTimeStep = undefined;
  await logAdminAction({
    adminId: req.user._id,
    action: 'USER_DELETED',
    targetType: 'User',
    targetId: deletedId,
    meta: { reason: req.valid.body.reason },
  });
  await target.save();
  res.status(200).json({ data: { id: deletedId, accountStatus: 'DELETED' } });
};
export const deleteUser = asyncHandler((req, res) => withLifecycleGuard(() => deleteUserLocked(req, res)));
