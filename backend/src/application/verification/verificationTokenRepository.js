export function createVerificationTokenRepositoryPort(adapter) {
  for (const method of ['findCandidate', 'consume']) if (typeof adapter?.[method] !== 'function') throw new TypeError(`Verification-token adapter must implement ${method}()`);
  return Object.freeze({ findCandidate: adapter.findCandidate.bind(adapter), consume: adapter.consume.bind(adapter) });
}
