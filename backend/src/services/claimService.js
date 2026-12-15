// claimService.js - the student side of claims: submit, view, list, withdraw.
import ItemReport, { PUBLIC_STATUSES } from '../models/ItemReport.js';
import ItemPrivateDetail from '../models/ItemPrivateDetail.js';
import Claim, { ACTIVE_CLAIM_STATUSES, statusFields } from '../models/Claim.js';
import { notFound, forbidden, conflict, validationError } from '../utils/ApiError.js';
import { skipFor, metaFor } from '../utils/pagination.js';
import { assertTransition } from './claimTransitions.js';

const fieldError = (message) => validationError('Validation failed', [{ field: 'answers', message }]);

// WHO may view a claim: the claimant and administrators. (One function, so the rule is easy to change.)
export function canViewClaim(user, claim) {
  return user.role === 'ADMIN' || String(claim.claimant?._id ?? claim.claimant) === String(user._id);
}

export async function submitClaim(user, itemId, answers) {
  const item = await ItemReport.findById(itemId);
  if (!item || !item.isPubliclyListed) throw notFound('Item not found');
  if (item.reportType !== 'FOUND') throw conflict('Only found items can be claimed');
  if (!PUBLIC_STATUSES.includes(item.status)) throw conflict('This item can no longer be claimed');
  if (String(item.reporter) === String(user._id)) throw forbidden('You cannot claim your own item');

  const already = await Claim.exists({ itemReport: item._id, claimant: user._id, isActive: true });
  if (already) throw conflict('You already have an active claim on this item');

  // There must be exactly one answer for each verification question.
  const detail = await ItemPrivateDetail.findOne({ itemReport: item._id });
  const questionIds = (detail?.verificationQuestions ?? []).map((q) => String(q._id));
  if (questionIds.length === 0) throw conflict('This item has no verification questions yet');

  const givenIds = answers.map((a) => a.questionId);
  if (new Set(givenIds).size !== givenIds.length) throw fieldError('Each question can be answered only once');
  if (givenIds.some((id) => !questionIds.includes(id))) throw fieldError('One of the answers is for an unknown question');
  if (questionIds.some((id) => !givenIds.includes(id))) throw fieldError('Answer every verification question');

  let claim;
  try {
    claim = await Claim.create({ itemReport: item._id, claimant: user._id, answers, status: 'SUBMITTED', isActive: true });
  } catch (err) {
    if (err.code === 11000) throw conflict('You already have an active claim on this item');
    throw err;
  }

  // The item becomes CLAIM_PENDING. If it changed in the meantime, undo the claim.
  const updated = await ItemReport.updateOne(
    { _id: item._id, status: { $in: PUBLIC_STATUSES } },
    { status: 'CLAIM_PENDING' }
  );
  if (updated.matchedCount === 0) {
    await Claim.deleteOne({ _id: claim._id });
    throw conflict('This item can no longer be claimed');
  }

  return loadClaim(claim._id);
}

// Loads a claim with the item (and the question texts), or throws 404.
export async function loadClaim(id) {
  const claim = await Claim.findById(id)
    .populate('itemReport')
    .populate('claimant', 'universityEmail displayName')
    .populate('reviewedBy', 'universityEmail displayName');
  if (!claim) throw notFound('Claim not found');
  const detail = await ItemPrivateDetail.findOne({ itemReport: claim.itemReport._id });
  return { claim, detail };
}

export async function getClaimFor(user, id) {
  const loaded = await loadClaim(id);
  if (!canViewClaim(user, loaded.claim)) throw forbidden('You cannot view this claim');
  return loaded;
}

export async function listMyClaims(user, query) {
  const filter = { claimant: user._id };
  const [claims, total] = await Promise.all([
    Claim.find(filter)
      .sort({ submittedAt: -1 })
      .skip(skipFor(query))
      .limit(query.limit)
      .populate('itemReport', 'title category status reportType'),
    Claim.countDocuments(filter),
  ]);
  return { claims, meta: metaFor(query, total) };
}

export async function withdrawClaim(user, id) {
  const claim = await Claim.findById(id);
  if (!claim) throw notFound('Claim not found');
  if (String(claim.claimant) !== String(user._id)) throw forbidden('Only the claimant can withdraw a claim');
  assertTransition(claim.status, 'WITHDRAWN');

  Object.assign(claim, statusFields('WITHDRAWN'), { decidedAt: new Date() });
  await claim.save();
  await reopenItemIfNoActiveClaims(claim.itemReport);
  return loadClaim(claim._id);
}

// When the last "waiting" claim disappears, the item goes back to OPEN.
export async function reopenItemIfNoActiveClaims(itemId) {
  const waiting = await Claim.exists({ itemReport: itemId, status: { $in: ACTIVE_CLAIM_STATUSES } });
  if (!waiting) {
    await ItemReport.updateOne({ _id: itemId, status: 'CLAIM_PENDING' }, { status: 'OPEN' });
  }
}
