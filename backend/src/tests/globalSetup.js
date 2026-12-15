// globalSetup.js - runs ONCE before all tests.
// Starts one in-memory MongoDB and shares its address with the test files.
// If TEST_MONGO_URI is set, that MongoDB is used instead (no download needed).
import { MongoMemoryServer } from 'mongodb-memory-server';

export default async function globalSetup() {
  if (process.env.TEST_MONGO_URI) return;
  const server = await MongoMemoryServer.create();
  globalThis.__MONGOD__ = server;
  process.env.TEST_MONGO_URI = server.getUri();
}
