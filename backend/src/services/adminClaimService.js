// adminClaimService.js - the administrator side of claims: list, approve/reject, mark returned.
import ItemReport from '../models/ItemReport.js';
import Claim, { statusFields } from '../models/Claim.js';
import { forbidden, conflict } from '../utils/ApiError.js';
import { skipFor, metaFor } from '../utils/pagination.js';
import { assertTransition } from './claimTransitions.js';
import { logAdminAction } from './auditService.js';
import { loadClaim, reopenItemIfNoActiveClaims } from './claimService.js';
import { withLifecycleGuard } from './lifecycleGuard.js';

// WHO may review a claim. Today: administrators, but never their own claim.
// The team has not decided this yet (ADR-10: finder, administrator or both), so the rule
// lives in this ONE function and is easy to change.
export function canReviewClaim(user, claim) {
  const isOwnClaim = String(claim.claimant?._id ?? claim.claimant) === String(user._id);
  return user.role === 'ADMIN' && !isOwnClaim;
}

export async function listClaimsForAdmin(query) {
  const filter = {};
  if (query.status) filter.status = query.status;
  const [claims, total] = await Promise.all([
    Claim.find(filter)
      .sort({ submittedAt: -1 })
      .skip(skipFor(query))
      .limit(query.limit)
      .populate('itemReport', 'title category status reportType')
      .populate('claimant', 'universityEmail displayName'),
    Claim.countDocuments(filter),
  ]);
  return { claims, meta: metaFor(query, total) };
}

async function loadReviewableClaim(admin, id) {
  const loaded = await loadClaim(id);
  if (!canReviewClaim(admin, loaded.claim)) throw forbidden('You cannot review this claim');
  return loaded;
}

async function reviewClaimLocked(admin, id, { decision, note }) {
  const { claim } = await loadReviewableClaim(admin, id);
  const item = claim.itemReport;
  const now = new Date();

  // A new claim is first "picked up" (UNDER_REVIEW), then decided.
  if (claim.status === 'SUBMITTED') {
    assertTransition('SUBMITTED', 'UNDER_REVIEW');
    claim.status = 'UNDER_REVIEW';
  }
  assertTransition(claim.status, decision);

  if (decision === 'APPROVED' && item.status !== 'CLAIM_PENDING') {
    throw conflict('This item is not waiting for a decision');
  }

  Object.assign(claim, statusFields(decision), {
    reviewedBy: admin._id,
    reviewNote: note || undefined,
    decidedAt: now,
  });
  await logAdminAction({
    adminId: admin._id,
    action: decision === 'APPROVED' ? 'CLAIM_APPROVED' : 'CLAIM_REJECTED',
    targetType: 'Claim',
    targetId: claim._id,
    meta: { itemId: String(item._id), note: note || null },
  });
  await claim.save();

  if (decision === 'APPROVED') {
    await ItemReport.updateOne({ _id: item._id }, { status: 'APPROVED' });
    // System action: competing claims on the same item are rejected.
    await Claim.updateMany(
      { itemReport: item._id, _id: { $ne: claim._id }, status: { $in: ['SUBMITTED', 'UNDER_REVIEW'] } },
      {
        ...statusFields('REJECTED'),
        reviewedBy: admin._id,
        reviewNote: 'Another claim was approved',
        decidedAt: now,
      }
    );
  } else {
    await reopenItemIfNoActiveClaims(item._id);
  }

  return loadClaim(claim._id);
}

export function reviewClaim(admin, id, input) {
  return withLifecycleGuard(() => reviewClaimLocked(admin, id, input));
}

// Placeholder until the handover-code feature exists: the admin confirms the item was handed over.
export async function markClaimReturned(admin, id) {
  const { claim } = await loadReviewableClaim(admin, id);
  assertTransition(claim.status, 'RETURNED');

  Object.assign(claim, statusFields('RETURNED'), { decidedAt: new Date() });
  await claim.save();
  await ItemReport.updateOne({ _id: claim.itemReport._id }, { status: 'RETURNED' });

  await logAdminAction({
    adminId: admin._id,
    action: 'CLAIM_RETURNED',
    targetType: 'Claim',
    targetId: claim._id,
    meta: { itemId: String(claim.itemReport._id) },
  });
  return loadClaim(claim._id);
}
