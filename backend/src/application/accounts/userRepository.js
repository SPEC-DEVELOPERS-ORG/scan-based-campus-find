const METHODS = ['createUser', 'findByEmail', 'findForLogin', 'findForPasswordInvite', 'saveUser', 'approveVerifiedUser'];
export function createUserRepositoryPort(adapter) {
  for (const method of METHODS) if (typeof adapter?.[method] !== 'function') throw new TypeError(`User adapter must implement ${method}()`);
  return Object.freeze(Object.fromEntries(METHODS.map((method) => [method, adapter[method].bind(adapter)])));
}
