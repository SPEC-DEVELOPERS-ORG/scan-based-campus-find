/**
 * Persistence port for claim use cases. Implementations return claim/item
 * records with the fields needed by the use cases and serializers.
 * The production implementation lives under infrastructure/adapters/mongo.
 */
export function createClaimRepositoryPort(adapter) {
  const methods = [
    'findItemById', 'findPrivateDetailByItemId', 'findClaimById', 'findActiveClaim', 'createClaim',
    'deleteClaim', 'updateItemStatusIfPublic', 'findClaimWithRelations',
    'findClaimsForUser', 'findClaimsForAdmin', 'saveClaim', 'hasWaitingClaims',
    'reopenItemIfWaiting', 'approveItem', 'rejectCompetingClaims', 'returnItem',
  ];
  for (const method of methods) {
    if (typeof adapter?.[method] !== 'function') {
      throw new TypeError(`Claim repository adapter must implement ${method}()`);
    }
  }
  return Object.freeze(Object.fromEntries(methods.map((method) => [method, adapter[method].bind(adapter)])));
}
