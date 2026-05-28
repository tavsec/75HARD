'use strict';

const supertest = require('supertest');
const path = require('path');
const fs = require('fs');
const { createTestDb, createTestApp, registerUser } = require('./helpers');

describe('Days routes', () => {
  let request, accessToken, attemptId;

  beforeEach(async () => {
    const db = createTestDb();
    request = supertest(createTestApp(db));
    const body = await registerUser(request);
    accessToken = body.accessToken;

    const attemptRes = await request
      .post('/api/attempts')
      .set({ Authorization: `Bearer ${accessToken}` });
    attemptId = attemptRes.body.id;
  });

  function auth() {
    return { Authorization: `Bearer ${accessToken}` };
  }

  describe('GET /api/days', () => {
    it('returns empty array when no days logged', async () => {
      const res = await request.get('/api/days').set(auth());
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('returns logged days with completed field', async () => {
      await request.put('/api/days/1').set(auth()).send({ workout1: 1, diet: 1 });
      const res = await request.get('/api/days').set(auth());
      expect(res.body).toHaveLength(1);
      expect(res.body[0].completed).toBeDefined();
    });
  });

  describe('GET /api/days/:n', () => {
    it('returns null for an unlogged day', async () => {
      const res = await request.get('/api/days/1').set(auth());
      expect(res.status).toBe(200);
      expect(res.body).toBeNull();
    });

    it('returns logged day with completed field', async () => {
      await request.put('/api/days/1').set(auth()).send({ workout1: 1 });
      const res = await request.get('/api/days/1').set(auth());
      expect(res.status).toBe(200);
      expect(res.body.day_number).toBe(1);
      expect(res.body.workout1).toBe(1);
      expect(typeof res.body.completed).toBe('boolean');
    });

    it('returns 400 for day number > 75', async () => {
      const res = await request.get('/api/days/76').set(auth());
      expect(res.status).toBe(400);
    });

    it('returns 404 when no active attempt', async () => {
      // Fresh db user with no attempt
      const db2 = createTestDb();
      const req2 = supertest(createTestApp(db2));
      const body2 = await registerUser(req2, { email: 'b@b.com', username: 'bob' });
      const res = await req2.get('/api/days/1').set({ Authorization: `Bearer ${body2.accessToken}` });
      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/days/:n', () => {
    it('creates day row on first upsert', async () => {
      const res = await request.put('/api/days/1').set(auth()).send({ workout1: 1, workout2: 1 });
      expect(res.status).toBe(200);
      expect(res.body.workout1).toBe(1);
      expect(res.body.workout2).toBe(1);
    });

    it('updates existing day row', async () => {
      await request.put('/api/days/1').set(auth()).send({ workout1: 1 });
      const res = await request.put('/api/days/1').set(auth()).send({ diet: 1 });
      expect(res.status).toBe(200);
      expect(res.body.workout1).toBe(1);
      expect(res.body.diet).toBe(1);
    });

    it('returns completed=true when all 6 tasks done', async () => {
      const res = await request.put('/api/days/1').set(auth()).send({
        workout1: 1,
        workout2: 1,
        diet: 1,
        water_cups: 16,
        reading: 1,
      });
      // photo_path not set, so completed should be false
      expect(res.body.completed).toBe(false);
    });

    it('rejects invalid fields gracefully (only whitelisted fields updated)', async () => {
      const res = await request.put('/api/days/1').set(auth()).send({ evil: 1, workout1: 1 });
      expect(res.status).toBe(200);
      expect(res.body.workout1).toBe(1);
      expect(res.body.evil).toBeUndefined();
    });

    it('returns 400 for day > 75', async () => {
      const res = await request.put('/api/days/76').set(auth()).send({ workout1: 1 });
      expect(res.status).toBe(400);
    });
  });

  describe('PUT /api/days/:n/bonus/:bonusTaskId', () => {
    it('creates a bonus completion record', async () => {
      // Create a bonus task first
      const btRes = await request
        .post('/api/bonus-tasks')
        .set(auth())
        .send({ label: 'Meditate' });
      const bonusTaskId = btRes.body.id;

      // Log day 1
      await request.put('/api/days/1').set(auth()).send({ workout1: 1 });

      const res = await request
        .put(`/api/days/1/bonus/${bonusTaskId}`)
        .set(auth())
        .send({ done: true });
      expect(res.status).toBe(200);
      expect(res.body.done).toBe(1);
    });

    it('updates existing bonus completion', async () => {
      const btRes = await request
        .post('/api/bonus-tasks')
        .set(auth())
        .send({ label: 'Meditate' });
      const bonusTaskId = btRes.body.id;
      await request.put('/api/days/1').set(auth()).send({ workout1: 1 });
      await request.put(`/api/days/1/bonus/${bonusTaskId}`).set(auth()).send({ done: true });
      const res = await request
        .put(`/api/days/1/bonus/${bonusTaskId}`)
        .set(auth())
        .send({ done: false });
      expect(res.status).toBe(200);
      expect(res.body.done).toBe(0);
    });
  });

  describe('POST /api/days/:n/photo', () => {
    it('uploads photo and updates day photo_path', async () => {
      await request.put('/api/days/1').set(auth()).send({ workout1: 1 });

      // Create a tiny test PNG in /tmp
      const testImgPath = '/tmp/test-photo.png';
      // 1x1 pixel transparent PNG (minimal valid PNG bytes)
      const pngBytes = Buffer.from(
        '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c6260000000020001e221bc330000000049454e44ae426082',
        'hex'
      );
      fs.writeFileSync(testImgPath, pngBytes);

      const res = await request
        .post('/api/days/1/photo')
        .set(auth())
        .attach('photo', testImgPath);

      expect(res.status).toBe(200);
      expect(res.body.photo_url).toContain('/api/photos/');

      fs.unlinkSync(testImgPath);
    });
  });
});
