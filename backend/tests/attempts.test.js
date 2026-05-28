'use strict';

const supertest = require('supertest');
const { createTestDb, createTestApp, registerUser } = require('./helpers');

describe('Attempts routes', () => {
  let request, accessToken;

  beforeEach(async () => {
    const db = createTestDb();
    request = supertest(createTestApp(db));
    const body = await registerUser(request);
    accessToken = body.accessToken;
  });

  function auth() {
    return { Authorization: `Bearer ${accessToken}` };
  }

  describe('POST /api/attempts', () => {
    it('creates a new active attempt and returns 201', async () => {
      const res = await request.post('/api/attempts').set(auth());
      expect(res.status).toBe(201);
      expect(res.body.is_active).toBe(1);
      expect(res.body.start_date).toBeTruthy();
    });

    it('deactivates the previous attempt when starting a new one', async () => {
      const first = await request.post('/api/attempts').set(auth());
      const second = await request.post('/api/attempts').set(auth());
      expect(second.status).toBe(201);

      const listRes = await request.get('/api/attempts').set(auth());
      const attempts = listRes.body;
      expect(attempts).toHaveLength(2);
      const firstAttempt = attempts.find((a) => a.id === first.body.id);
      expect(firstAttempt.is_active).toBe(0);
      expect(firstAttempt.ended_at).toBeTruthy();
    });

    it('returns 401 without auth', async () => {
      const res = await request.post('/api/attempts');
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/attempts', () => {
    it('returns empty array when no attempts', async () => {
      const res = await request.get('/api/attempts').set(auth());
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('returns attempts newest first', async () => {
      await request.post('/api/attempts').set(auth());
      await request.post('/api/attempts').set(auth());
      const res = await request.get('/api/attempts').set(auth());
      expect(res.body).toHaveLength(2);
      expect(res.body[0].id).toBeGreaterThan(res.body[1].id);
    });
  });

  describe('GET /api/attempts/active', () => {
    it('returns null when no active attempt', async () => {
      const res = await request.get('/api/attempts/active').set(auth());
      expect(res.status).toBe(200);
      expect(res.body).toBeNull();
    });

    it('returns the active attempt', async () => {
      await request.post('/api/attempts').set(auth());
      const res = await request.get('/api/attempts/active').set(auth());
      expect(res.status).toBe(200);
      expect(res.body.is_active).toBe(1);
    });
  });

  describe('GET /api/attempts/:id', () => {
    it('returns attempt by id', async () => {
      const created = await request.post('/api/attempts').set(auth());
      const res = await request.get(`/api/attempts/${created.body.id}`).set(auth());
      expect(res.status).toBe(200);
      expect(res.body.id).toBe(created.body.id);
    });

    it('returns 404 for unknown id', async () => {
      const res = await request.get('/api/attempts/9999').set(auth());
      expect(res.status).toBe(404);
    });

    it('returns 404 for another user\'s attempt', async () => {
      const created = await request.post('/api/attempts').set(auth());

      // Register second user
      const res2 = await request.post('/api/auth/register').send({
        email: 'bob@b.com', username: 'bob', password: 'password123',
      });
      const token2 = res2.body.accessToken;
      const res = await request.get(`/api/attempts/${created.body.id}`).set({ Authorization: `Bearer ${token2}` });
      expect(res.status).toBe(404);
    });
  });
});
