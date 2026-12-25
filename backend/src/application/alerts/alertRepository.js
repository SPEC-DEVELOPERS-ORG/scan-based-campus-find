const METHODS = ['countActiveForUser', 'create', 'listForUser', 'deleteForUser', 'findMatchingAlerts'];

export function createAlertRepositoryPort(adapter) {
  for (const method of METHODS) {
    if (typeof adapter?.[method] !== 'function') throw new TypeError(`Alert repository adapter must implement ${method}()`);
  }
  return Object.freeze(Object.fromEntries(METHODS.map((method) => [method, adapter[method].bind(adapter)])));
}
