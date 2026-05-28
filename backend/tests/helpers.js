'use strict';

const Database = require('better-sqlite3');
const { migrate } = require('../src/db/schema');
const { createApp } = require('../src/app');

/**
 * Returns a fresh in-memory better-sqlite3 instance with schema applied.
 */
function createTestDb() {
  const db = new Database(':memory:');
  migrate(db);
  return db;
}

/**
 * Returns a supertest-compatible Express app backed by the given db.
 */
function createTestApp(db) {
  return createApp(db);
}

/**
 * Registers a user via the API and returns the response body.
 */
async function registerUser(request, data = {}) {
  const payload = {
    email: data.email || 'test@example.com',
    username: data.username || 'testuser',
    password: data.password || 'password123',
  };
  const res = await request.post('/api/auth/register').send(payload);
  return res.body;
}

/**
 * Logs in a user via the API and returns the response body.
 */
async function loginUser(request, data = {}) {
  const payload = {
    email: data.email || 'test@example.com',
    password: data.password || 'password123',
  };
  const res = await request.post('/api/auth/login').send(payload);
  return res.body;
}

module.exports = { createTestDb, createTestApp, registerUser, loginUser };
