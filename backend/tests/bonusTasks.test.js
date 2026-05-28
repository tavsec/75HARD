'use strict';

const supertest = require('supertest');
const { createTestDb, createTestApp, registerUser } = require('./helpers');

describe('Bonus Tasks routes', () => {
  let request, accessToken, attemptId;

  beforeEach(async () => {
    const db = createTestDb();
    request = supertest(createTestApp(db));
    const body = await registerUser(request);
    accessToken = body.accessToken;
    const atRes = await request
      .post('/api/attempts')
      .set({ Authorization: `Bearer ${accessToken}` });
    attemptId = atRes.body.id;
  });

  function auth() {
    return { Authorization: `Bearer ${accessToken}` };
  }

  describe('GET /api/bonus-tasks', () => {
    it('returns empty array when none exist', async () => {
      const res = await request.get('/api/bonus-tasks').set(auth());
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('returns tasks for active attempt', async () => {
      await request.post('/api/bonus-tasks').set(auth()).send({ label: 'Meditate' });
      const res = await request.get('/api/bonus-tasks').set(auth());
      expect(res.body).toHaveLength(1);
      expect(res.body[0].label).toBe('Meditate');
    });
  });

  describe('POST /api/bonus-tasks', () => {
    it('creates a task and returns 201', async () => {
      const res = await request.post('/api/bonus-tasks').set(auth()).send({ label: 'Cold shower' });
      expect(res.status).toBe(201);
      expect(res.body.label).toBe('Cold shower');
      expect(res.body.attempt_id).toBe(attemptId);
    });

    it('returns 400 when label is missing', async () => {
      const res = await request.post('/api/bonus-tasks').set(auth()).send({});
      expect(res.status).toBe(400);
    });

    it('returns 404 when no active attempt', async () => {
      const db2 = createTestDb();
      const req2 = supertest(createTestApp(db2));
      const body2 = await registerUser(req2, { email: 'c@c.com', username: 'carol' });
      const res = await req2
        .post('/api/bonus-tasks')
        .set({ Authorization: `Bearer ${body2.accessToken}` })
        .send({ label: 'Test' });
      expect(res.status).toBe(404);
    });
  });

  describe('PATCH /api/bonus-tasks/:id', () => {
    it('updates label', async () => {
      const created = await request.post('/api/bonus-tasks').set(auth()).send({ label: 'Old label' });
      const res = await request
        .patch(`/api/bonus-tasks/${created.body.id}`)
        .set(auth())
        .send({ label: 'New label' });
      expect(res.status).toBe(200);
      expect(res.body.label).toBe('New label');
    });

    it('updates sort_order', async () => {
      const created = await request.post('/api/bonus-tasks').set(auth()).send({ label: 'Task' });
      const res = await request
        .patch(`/api/bonus-tasks/${created.body.id}`)
        .set(auth())
        .send({ sort_order: 5 });
      expect(res.status).toBe(200);
      expect(res.body.sort_order).toBe(5);
    });

    it('returns 404 for unknown task', async () => {
      const res = await request.patch('/api/bonus-tasks/9999').set(auth()).send({ label: 'X' });
      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /api/bonus-tasks/:id', () => {
    it('deletes task and returns 204', async () => {
      const created = await request.post('/api/bonus-tasks').set(auth()).send({ label: 'Delete me' });
      const res = await request.delete(`/api/bonus-tasks/${created.body.id}`).set(auth());
      expect(res.status).toBe(204);

      const list = await request.get('/api/bonus-tasks').set(auth());
      expect(list.body).toHaveLength(0);
    });

    it('returns 404 for unknown task', async () => {
      const res = await request.delete('/api/bonus-tasks/9999').set(auth());
      expect(res.status).toBe(404);
    });
  });
});
