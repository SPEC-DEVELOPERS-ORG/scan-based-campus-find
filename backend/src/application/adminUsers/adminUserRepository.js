const METHODS = ['listUsers', 'countActiveAdmins', 'findUserById', 'saveUser', 'findItemIdsByReporter', 'hasUnresolvedApprovedClaim', 'findWithdrawnClaims', 'findActiveClaims', 'hasActiveClaimsForItem', 'reopenItemIfPending', 'unsetMfaFields'];
export function createAdminUserRepositoryPort(adapter) {
  for (const method of METHODS) if (typeof adapter?.[method] !== 'function') throw new TypeError(`Admin-user adapter must implement ${method}()`);
  return Object.freeze(Object.fromEntries(METHODS.map((method) => [method, adapter[method].bind(adapter)])));
}
