export function createItemQueryRepositoryPort(adapter) {
  const methods = ['searchPublic', 'listForReporter', 'findById', 'findPrivateDetail', 'saveItem', 'saveItemOnly'];
  for (const method of methods) if (typeof adapter?.[method] !== 'function') throw new TypeError(`Item-query adapter must implement ${method}()`);
  return Object.freeze(Object.fromEntries(methods.map((method) => [method, adapter[method].bind(adapter)])));
}
