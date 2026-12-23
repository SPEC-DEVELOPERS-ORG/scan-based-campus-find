// claimTransitions.js - the ONLY place that says which claim status changes are allowed.
// Every status change in the project must go through canTransition / assertTransition.
import { conflict } from '../utils/ApiError.js';
import { canTransitionClaim } from '../domain/claims/claimPolicy.js';

export const canTransition = canTransitionClaim;

export function assertTransition(from, to) {
  if (!canTransition(from, to)) {
    throw conflict(`A claim that is ${from} cannot change to ${to}`);
  }
}
