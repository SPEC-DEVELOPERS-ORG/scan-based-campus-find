export function createAccountRiskRepositoryPort(adapter) {
  for (const method of ['incrementDailyUsage', 'decrementOverLimitUsage', 'countRecentRegistrations']) if (typeof adapter?.[method] !== 'function') throw new TypeError(`Account-risk adapter must implement ${method}()`);
  return Object.freeze(Object.fromEntries(['incrementDailyUsage', 'decrementOverLimitUsage', 'countRecentRegistrations'].map((method) => [method, adapter[method].bind(adapter)])));
}
