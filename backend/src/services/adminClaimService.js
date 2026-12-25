// Administrator claim use cases. All external effects arrive through injected ports.
import { forbidden, conflict } from '../utils/ApiError.js';
import { assertTransition } from './claimTransitions.js';
import { canReviewClaim, claimStatusFields } from '../domain/claims/claimPolicy.js';
export { canReviewClaim } from '../domain/claims/claimPolicy.js';

export function createAdminClaimUseCases({ claimRepository, loadClaim, reopenItemIfNoActiveClaims, audit, withLifecycleGuard }) {
  async function listClaimsForAdmin(query) {
    return claimRepository.findClaimsForAdmin(query);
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
    if (claim.status === 'SUBMITTED') {
      assertTransition('SUBMITTED', 'UNDER_REVIEW');
      claim.status = 'UNDER_REVIEW';
    }
    assertTransition(claim.status, decision);
    if (decision === 'APPROVED' && item.status !== 'CLAIM_PENDING') throw conflict('This item is not waiting for a decision');

    Object.assign(claim, claimStatusFields(decision), {
      reviewedBy: admin._id,
      reviewNote: note || undefined,
      decidedAt: now,
    });
    await audit({
      adminId: admin._id,
      action: decision === 'APPROVED' ? 'CLAIM_APPROVED' : 'CLAIM_REJECTED',
      targetType: 'Claim',
      targetId: claim._id,
      meta: { itemId: String(item._id), note: note || null },
    });
    await claimRepository.saveClaim(claim);

    if (decision === 'APPROVED') {
      await claimRepository.approveItem(item._id);
      await claimRepository.rejectCompetingClaims(claim._id, item._id, admin._id, now);
    } else {
      await reopenItemIfNoActiveClaims(item._id);
    }
    return loadClaim(claim._id);
  }

  const reviewClaim = (admin, id, input) => withLifecycleGuard(() => reviewClaimLocked(admin, id, input));

  async function markClaimReturned(admin, id) {
    const { claim } = await loadReviewableClaim(admin, id);
    assertTransition(claim.status, 'RETURNED');
    Object.assign(claim, claimStatusFields('RETURNED'), { decidedAt: new Date() });
    await claimRepository.saveClaim(claim);
    await claimRepository.returnItem(claim.itemReport._id);
    await audit({
      adminId: admin._id,
      action: 'CLAIM_RETURNED',
      targetType: 'Claim',
      targetId: claim._id,
      meta: { itemId: String(claim.itemReport._id) },
    });
    return loadClaim(claim._id);
  }

  return Object.freeze({ listClaimsForAdmin, reviewClaim, markClaimReturned });
}
