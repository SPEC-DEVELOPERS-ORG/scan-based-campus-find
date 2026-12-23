export function createImageRepositoryPort(adapter) {
  for (const method of ['saveItem', 'findPrivateDetail', 'findItemByImageKey']) if (typeof adapter?.[method] !== 'function') throw new TypeError(`Image adapter must implement ${method}()`);
  return Object.freeze(Object.fromEntries(['saveItem', 'findPrivateDetail', 'findItemByImageKey'].map((method) => [method, adapter[method].bind(adapter)])));
}
