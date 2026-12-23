// Claim rules that do not depend on Express or persistence.
const ALLOWED_TRANSITIONS = Object.freeze({
  SUBMITTED: ['UNDER_REVIEW', 'WITHDRAWN'],
  UNDER_REVIEW: ['APPROVED', 'REJECTED', 'WITHDRAWN'],
  APPROVED: ['RETURNED', 'EXPIRED'],
  REJECTED: [],
  WITHDRAWN: [],
  RETURNED: [],
  EXPIRED: [],
});
const ACTIVE_CLAIM_STATUSES = ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED'];
export const PUBLIC_ITEM_STATUSES = ['OPEN', 'CLAIM_PENDING'];

export const canTransitionClaim = (from, to) => (ALLOWED_TRANSITIONS[from] ?? []).includes(to);
export const claimStatusFields = (status) => ({ status, isActive: ACTIVE_CLAIM_STATUSES.includes(status) });

export function canViewClaim(user, claim) {
  return user.role === 'ADMIN' || String(claim.claimant?._id ?? claim.claimant) === String(user._id);
}

export function canReviewClaim(user, claim) {
  const isOwnClaim = String(claim.claimant?._id ?? claim.claimant) === String(user._id);
  return user.role === 'ADMIN' && !isOwnClaim;
}
