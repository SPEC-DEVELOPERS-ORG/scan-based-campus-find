export function createLifecycleRepositoryPort(adapter) {
  for (const method of ['acquire', 'heartbeat', 'release']) if (typeof adapter?.[method] !== 'function') throw new TypeError(`Lifecycle repository adapter must implement ${method}()`);
  return Object.freeze(Object.fromEntries(['acquire', 'heartbeat', 'release'].map((method) => [method, adapter[method].bind(adapter)])));
}
