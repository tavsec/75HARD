'use strict';

const supertest = require('supertest');
const { createTestDb, createTestApp, registerUser } = require('./helpers');

describe('Me routes', () => {
  let request;

  beforeEach(() => {
    const db = createTestDb();
    request = supertest(createTestApp(db));
  });

  describe('GET /api/me', () => {
    it('returns user profile when authenticated', async () => {
      const { accessToken, user } = await registerUser(request);
      const res = await request
        .get('/api/me')
        .set('Authorization', `Bearer ${accessToken}`);
      expect(res.status).toBe(200);
      expect(res.body.email).toBe(user.email);
      expect(res.body.username).toBe(user.username);
      expect(res.body.password_hash).toBeUndefined();
      expect(res.body.accent).toBe('#22C55E');
    });

    it('returns 401 without token', async () => {
      const res = await request.get('/api/me');
      expect(res.status).toBe(401);
    });
  });

  describe('PATCH /api/me', () => {
    it('updates accent color', async () => {
      const { accessToken } = await registerUser(request);
      const res = await request
        .patch('/api/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ accent: '#FF4D1F' });
      expect(res.status).toBe(200);
      expect(res.body.accent).toBe('#FF4D1F');
    });

    it('ignores unknown fields', async () => {
      const { accessToken } = await registerUser(request);
      const res = await request
        .patch('/api/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ accent: '#E8FF3A', evil: 'payload' });
      expect(res.status).toBe(200);
      expect(res.body.accent).toBe('#E8FF3A');
      expect(res.body.evil).toBeUndefined();
    });

    it('returns 401 without token', async () => {
      const res = await request.patch('/api/me').send({ accent: '#FF4D1F' });
      expect(res.status).toBe(401);
    });
  });
});
