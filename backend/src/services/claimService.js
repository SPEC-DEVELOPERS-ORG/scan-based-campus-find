// Claim application use cases. Persistence is supplied through a port by the composition root.
import { notFound, forbidden, conflict, validationError } from '../utils/ApiError.js';
import { assertTransition } from './claimTransitions.js';
import { canViewClaim, claimStatusFields, PUBLIC_ITEM_STATUSES } from '../domain/claims/claimPolicy.js';
export { canViewClaim } from '../domain/claims/claimPolicy.js';

const fieldError = (message) => validationError('Validation failed', [{ field: 'answers', message }]);

export function createClaimUseCases(claimRepository) {
  async function submitClaim(user, itemId, answers) {
    const item = await claimRepository.findItemById(itemId);
    if (!item || !item.isPubliclyListed) throw notFound('Item not found');
    if (item.reportType !== 'FOUND') throw conflict('Only found items can be claimed');
    if (!PUBLIC_ITEM_STATUSES.includes(item.status)) throw conflict('This item can no longer be claimed');
    if (String(item.reporter) === String(user._id)) throw forbidden('You cannot claim your own item');

    if (await claimRepository.findActiveClaim(item._id, user._id)) throw conflict('You already have an active claim on this item');
    const detail = await claimRepository.findPrivateDetailByItemId(item._id);
    const questionIds = (detail?.verificationQuestions ?? []).map((q) => String(q._id));
    if (questionIds.length === 0) throw conflict('This item has no verification questions yet');
    const givenIds = answers.map((answer) => answer.questionId);
    if (new Set(givenIds).size !== givenIds.length) throw fieldError('Each question can be answered only once');
    if (givenIds.some((id) => !questionIds.includes(id))) throw fieldError('One of the answers is for an unknown question');
    if (questionIds.some((id) => !givenIds.includes(id))) throw fieldError('Answer every verification question');

    let claim;
    try {
      claim = await claimRepository.createClaim({ itemReport: item._id, claimant: user._id, answers, status: 'SUBMITTED', isActive: true });
    } catch (error) {
      if (error.code === 11000) throw conflict('You already have an active claim on this item');
      throw error;
    }
    const updated = await claimRepository.updateItemStatusIfPublic(item._id, 'CLAIM_PENDING');
    if (updated.matchedCount === 0) {
      await claimRepository.deleteClaim(claim._id);
      throw conflict('This item can no longer be claimed');
    }
    return loadClaim(claim._id);
  }

  async function loadClaim(id) {
    const claim = await claimRepository.findClaimWithRelations(id);
    if (!claim) throw notFound('Claim not found');
    const detail = await claimRepository.findPrivateDetailByItemId(claim.itemReport._id);
    return { claim, detail };
  }

  async function getClaimFor(user, id) {
    const loaded = await loadClaim(id);
    if (!canViewClaim(user, loaded.claim)) throw forbidden('You cannot view this claim');
    return loaded;
  }

  const listMyClaims = (user, query) => claimRepository.findClaimsForUser(user._id, query);

  async function reopenItemIfNoActiveClaims(itemId) {
    const waiting = await claimRepository.hasWaitingClaims(itemId);
    if (!waiting) await claimRepository.reopenItemIfWaiting(itemId);
  }

  async function withdrawClaim(user, id) {
    const claim = await claimRepository.findClaimById(id);
    if (!claim) throw notFound('Claim not found');
    if (String(claim.claimant) !== String(user._id)) throw forbidden('Only the claimant can withdraw a claim');
    assertTransition(claim.status, 'WITHDRAWN');
    Object.assign(claim, claimStatusFields('WITHDRAWN'), { decidedAt: new Date() });
    await claimRepository.saveClaim(claim);
    await reopenItemIfNoActiveClaims(claim.itemReport);
    return loadClaim(claim._id);
  }

  return Object.freeze({ submitClaim, loadClaim, getClaimFor, listMyClaims, withdrawClaim, reopenItemIfNoActiveClaims });
}
