// claimTransitions.js - the ONLY place that says which claim status changes are allowed.
// Every status change in the project must go through canTransition / assertTransition.
import { conflict } from '../utils/ApiError.js';

const ALLOWED = {
  SUBMITTED: ['UNDER_REVIEW', 'WITHDRAWN'],
  UNDER_REVIEW: ['APPROVED', 'REJECTED', 'WITHDRAWN'],
  APPROVED: ['RETURNED', 'EXPIRED'],
  REJECTED: [],
  WITHDRAWN: [],
  RETURNED: [],
  EXPIRED: [],
};

export const canTransition = (from, to) => (ALLOWED[from] ?? []).includes(to);

export function assertTransition(from, to) {
  if (!canTransition(from, to)) {
    throw conflict(`A claim that is ${from} cannot change to ${to}`);
  }
}
