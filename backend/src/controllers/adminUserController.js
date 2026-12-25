// adminUserController.js - administrator user lifecycle and review queue.
import { toSafeUser } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound, conflict } from '../utils/ApiError.js';
import { auditUseCases } from '../infrastructure/composition/audit.js';
import { accountVerificationUseCases } from '../infrastructure/composition/accountVerification.js';
import { sendEmail, accountApprovedEmail } from '../services/emailService.js';
import { logSecurityEvent } from '../services/securityLogService.js';
import { adminUserRepository } from '../infrastructure/composition/adminUsers.js';
import { claimUseCases } from '../infrastructure/composition/claims.js';
import { itemUseCases } from '../infrastructure/composition/items.js';
import config from '../config/env.js';
import { lifecycleUseCases } from '../infrastructure/composition/lifecycle.js';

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
  const { users, meta } = await adminUserRepository.listUsers(filter, pagination);
  res.status(200).json({ data: users.map(toSafeUser), meta });
});

export const createUser = asyncHandler(async (req, res) => {
  const user = await accountVerificationUseCases.createAdminStudent(req.valid.body, req.user, req);
  res.status(201).json({ data: user });
});

export const reissueInvite = asyncHandler(async (req, res) => {
  await accountVerificationUseCases.reissuePasswordSetup(req.params.id, req.user, req);
  res.status(200).json({ data: { message: 'If this account is eligible, a password setup email was sent.' } });
});

export async function ensureNotLastActiveAdmin(target) {
  if (target.role !== 'ADMIN' || target.accountStatus !== 'ACTIVE') return;
  const activeAdmins = await adminUserRepository.countActiveAdmins();
  if (activeAdmins <= 1) throw conflict('The last active administrator cannot be deleted');
}

const updateUserStatusLocked = async (req, res) => {
  const { accountStatus } = req.valid.body;
  const target = await adminUserRepository.findUserById(req.params.id);
  if (!target || target.accountStatus === 'DELETED') throw notFound('User not found');

  if (String(req.user._id) === String(target._id)) {
    throw conflict('You cannot change the status of your own account');
  }

  const previousStatus = target.accountStatus;
  target.accountStatus = accountStatus;

  const approved = previousStatus === 'PENDING_REVIEW' && accountStatus === 'ACTIVE';
  await auditUseCases.logAdminAction({
    adminId: req.user._id,
    action: approved ? 'USER_ACCOUNT_APPROVED' : 'USER_STATUS_CHANGED',
    targetType: 'User',
    targetId: target._id,
    meta: { from: previousStatus, to: accountStatus },
  });
  await adminUserRepository.saveUser(target);
  if (approved) {
    try {
      await sendEmail({ to: target.universityEmail, ...accountApprovedEmail(`${config.frontendUrl}/login`) });
    } catch {
      logSecurityEvent('email.delivery_failed', req, { userId: String(target._id) });
    }
  }

  res.status(200).json({ data: toSafeUser(target) });
};
export const updateUserStatus = asyncHandler((req, res) => lifecycleUseCases.withLifecycleGuard(() => updateUserStatusLocked(req, res)));

const deleteUserLocked = async (req, res) => {
  const target = await adminUserRepository.findUserById(req.params.id,
    '+passwordHash +verificationTokenHash +verificationTokenExpiresAt +verificationPurpose +registrationIpHash'
  );
  if (!target || target.accountStatus === 'DELETED') throw notFound('User not found');
  if (String(req.user._id) === String(target._id)) throw conflict('You cannot delete your own account');

  await ensureNotLastActiveAdmin(target);

  const targetItemIds = await adminUserRepository.findItemIdsByReporter(target._id);
  const unresolvedApprovedClaim = await adminUserRepository.hasUnresolvedApprovedClaim(target._id, targetItemIds);
  if (unresolvedApprovedClaim) {
    throw conflict('Resolve the approved claim before deleting this account');
  }

  const priorWithdrawn = await adminUserRepository.findWithdrawnClaims(target._id);
  const activeClaims = await adminUserRepository.findActiveClaims(target._id);
  for (const claim of activeClaims) await claimUseCases.withdrawClaim(target, claim._id);
  for (const claim of priorWithdrawn) {
    const openClaims = await adminUserRepository.hasActiveClaimsForItem(claim.itemReport);
    if (!openClaims) await adminUserRepository.reopenItemIfPending(claim.itemReport);
  }
  await itemUseCases.closeOpenReportsForDeletedUser(target._id);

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
  await auditUseCases.logAdminAction({
    adminId: req.user._id,
    action: 'USER_DELETED',
    targetType: 'User',
    targetId: deletedId,
    meta: { reason: req.valid.body.reason },
  });
  await adminUserRepository.saveUser(target);
  await adminUserRepository.unsetMfaFields(target._id);
  res.status(200).json({ data: { id: deletedId, accountStatus: 'DELETED' } });
};
export const deleteUser = asyncHandler((req, res) => lifecycleUseCases.withLifecycleGuard(() => deleteUserLocked(req, res)));
