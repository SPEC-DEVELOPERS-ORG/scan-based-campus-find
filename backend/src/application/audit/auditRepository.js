export function createAuditRepositoryPort(adapter) {
  if (typeof adapter?.append !== 'function') throw new TypeError('Audit repository adapter must implement append()');
  return Object.freeze({ append: adapter.append.bind(adapter) });
}
