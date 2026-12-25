const METHODS = ['listActiveLocations', 'listAllLocations', 'createLocation', 'findLocationById', 'saveLocation', 'findClaimableItem', 'findVerificationDetail', 'listUnlistedItems'];
export function createCatalogRepositoryPort(adapter) {
  for (const method of METHODS) if (typeof adapter?.[method] !== 'function') throw new TypeError(`Catalog repository adapter must implement ${method}()`);
  return Object.freeze(Object.fromEntries(METHODS.map((method) => [method, adapter[method].bind(adapter)])));
}
