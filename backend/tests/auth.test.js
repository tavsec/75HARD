'use strict';

const supertest = require('supertest');
const { createTestDb, createTestApp } = require('./helpers');

describe('Auth routes', () => {
  let request;

  beforeEach(() => {
    const db = createTestDb();
    request = supertest(createTestApp(db));
  });

  // --- Register ---
  describe('POST /api/auth/register', () => {
    it('creates user and returns 201 with tokens', async () => {
      const res = await request.post('/api/auth/register').send({
        email: 'a@b.com',
        username: 'alice',
        password: 'password123',
      });
      expect(res.status).toBe(201);
      expect(res.body.accessToken).toMatch(/^ey/);
      expect(res.body.refreshToken).toBeTruthy();
      expect(res.body.user.email).toBe('a@b.com');
      expect(res.body.user.username).toBe('alice');
      expect(res.body.user.password_hash).toBeUndefined();
    });

    it('returns 409 when email already taken', async () => {
      await request.post('/api/auth/register').send({ email: 'a@b.com', username: 'alice', password: 'pw' });
      const res = await request.post('/api/auth/register').send({ email: 'a@b.com', username: 'alice2', password: 'pw' });
      expect(res.status).toBe(409);
    });

    it('returns 409 when username already taken', async () => {
      await request.post('/api/auth/register').send({ email: 'a@b.com', username: 'alice', password: 'pw' });
      const res = await request.post('/api/auth/register').send({ email: 'b@b.com', username: 'alice', password: 'pw' });
      expect(res.status).toBe(409);
    });

    it('returns 400 when required fields are missing', async () => {
      const res = await request.post('/api/auth/register').send({ email: 'a@b.com' });
      expect(res.status).toBe(400);
    });
  });

  // --- Login ---
  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request.post('/api/auth/register').send({
        email: 'a@b.com',
        username: 'alice',
        password: 'password123',
      });
    });

    it('returns 200 with tokens on valid credentials', async () => {
      const res = await request.post('/api/auth/login').send({ email: 'a@b.com', password: 'password123' });
      expect(res.status).toBe(200);
      expect(res.body.accessToken).toMatch(/^ey/);
      expect(res.body.refreshToken).toBeTruthy();
      expect(res.body.user.email).toBe('a@b.com');
    });

    it('returns 401 on wrong password', async () => {
      const res = await request.post('/api/auth/login').send({ email: 'a@b.com', password: 'wrong' });
      expect(res.status).toBe(401);
    });

    it('returns 401 on unknown email', async () => {
      const res = await request.post('/api/auth/login').send({ email: 'unknown@b.com', password: 'pw' });
      expect(res.status).toBe(401);
    });
  });

  // --- Refresh ---
  describe('POST /api/auth/refresh', () => {
    let refreshToken;

    beforeEach(async () => {
      const res = await request.post('/api/auth/register').send({
        email: 'a@b.com',
        username: 'alice',
        password: 'password123',
      });
      refreshToken = res.body.refreshToken;
    });

    it('returns new tokens', async () => {
      const res = await request.post('/api/auth/refresh').send({ refreshToken });
      expect(res.status).toBe(200);
      expect(res.body.accessToken).toMatch(/^ey/);
      expect(res.body.refreshToken).toBeTruthy();
    });

    it('invalidates the old refresh token (rotation)', async () => {
      await request.post('/api/auth/refresh').send({ refreshToken });
      const res2 = await request.post('/api/auth/refresh').send({ refreshToken });
      expect(res2.status).toBe(401);
    });

    it('returns 401 on invalid token', async () => {
      const res = await request.post('/api/auth/refresh').send({ refreshToken: 'not-a-real-token' });
      expect(res.status).toBe(401);
    });

    it('returns 400 when refreshToken field missing', async () => {
      const res = await request.post('/api/auth/refresh').send({});
      expect(res.status).toBe(400);
    });
  });

  // --- Logout ---
  describe('POST /api/auth/logout', () => {
    it('returns 204 and invalidates the token', async () => {
      const regRes = await request.post('/api/auth/register').send({
        email: 'a@b.com',
        username: 'alice',
        password: 'password123',
      });
      const { refreshToken } = regRes.body;

      const logoutRes = await request.post('/api/auth/logout').send({ refreshToken });
      expect(logoutRes.status).toBe(204);

      // Attempt refresh after logout — should fail
      const refreshRes = await request.post('/api/auth/refresh').send({ refreshToken });
      expect(refreshRes.status).toBe(401);
    });

    it('returns 204 even with an unknown token (idempotent)', async () => {
      const res = await request.post('/api/auth/logout').send({ refreshToken: 'unknown' });
      expect(res.status).toBe(204);
    });
  });
});
