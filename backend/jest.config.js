// jest.config.js - test settings. Tests live in src/tests and end with .test.js
export default {
  testEnvironment: 'node',
  transform: {}, // we use native ES modules, so no Babel transform
  setupFiles: ['<rootDir>/src/tests/setup.js'],
  testMatch: ['**/src/tests/**/*.test.js'],
  globalSetup: '<rootDir>/src/tests/globalSetup.js',
  globalTeardown: '<rootDir>/src/tests/globalTeardown.js',
  testTimeout: 30000,
};
