'use strict';

module.exports = {
  testEnvironment: 'node',
  setupFiles: ['./tests/setup-env.js'],
  testMatch: ['**/tests/**/*.test.js'],
  forceExit: true,
  runInBand: true,
};
