const METHODS = ['findLocationById', 'createReport', 'createPrivateDetail', 'deleteReport', 'closeOpenReportsForUser'];
export function createItemRepositoryPort(adapter) {
  for (const method of METHODS) {
    if (typeof adapter?.[method] !== 'function') throw new TypeError(`Item repository adapter must implement ${method}()`);
  }
  return Object.freeze(Object.fromEntries(METHODS.map((method) => [method, adapter[method].bind(adapter)])));
}
