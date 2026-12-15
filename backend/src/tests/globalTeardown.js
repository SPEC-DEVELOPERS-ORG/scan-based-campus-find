// globalTeardown.js - runs ONCE after all tests: stops the in-memory MongoDB.
export default async function globalTeardown() {
  if (globalThis.__MONGOD__) {
    await globalThis.__MONGOD__.stop();
  }
}
