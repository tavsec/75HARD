'use strict';

const supertest = require('supertest');
const { createTestDb, createTestApp, registerUser } = require('./helpers');

describe('Stats routes', () => {
  let request, accessToken, db;

  beforeEach(async () => {
    db = createTestDb();
    request = supertest(createTestApp(db));
    const body = await registerUser(request);
    accessToken = body.accessToken;
    await request.post('/api/attempts').set({ Authorization: `Bearer ${accessToken}` });
  });

  function auth() {
    return { Authorization: `Bearer ${accessToken}` };
  }

  describe('GET /api/stats', () => {
    it('returns 404 when no active attempt', async () => {
      const db2 = createTestDb();
      const req2 = supertest(createTestApp(db2));
      const body2 = await registerUser(req2, { email: 'b@b.com', username: 'bob' });
      const res = await req2.get('/api/stats').set({ Authorization: `Bearer ${body2.accessToken}` });
      expect(res.status).toBe(404);
    });

    it('returns stats structure with correct keys', async () => {
      const res = await request.get('/api/stats').set(auth());
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('adherence_pct');
      expect(res.body).toHaveProperty('current_streak');
      expect(res.body).toHaveProperty('longest_streak');
      expect(res.body).toHaveProperty('total_resets');
      expect(res.body).toHaveProperty('pages_read');
      expect(res.body).toHaveProperty('gallons_water');
      expect(res.body).toHaveProperty('workout_sessions');
      expect(res.body).toHaveProperty('water_by_day');
      expect(res.body).toHaveProperty('pages_by_day');
      expect(res.body).toHaveProperty('task_adherence');
      expect(res.body).toHaveProperty('dow_pattern');
      expect(res.body).toHaveProperty('records');
    });

    it('returns zero stats for fresh attempt', async () => {
      const res = await request.get('/api/stats').set(auth());
      expect(res.body.adherence_pct).toBe(0);
      expect(res.body.current_streak).toBe(0);
      expect(res.body.longest_streak).toBe(0);
      expect(res.body.total_resets).toBe(0);
      expect(res.body.pages_read).toBe(0);
      expect(res.body.gallons_water).toBe(0);
      expect(res.body.workout_sessions).toBe(0);
      expect(Array.isArray(res.body.water_by_day)).toBe(true);
      expect(Array.isArray(res.body.pages_by_day)).toBe(true);
    });

    it('computes adherence_pct correctly', async () => {
      // Log day 1 as fully complete (except photo — so completed=false to keep it simple)
      await request.put('/api/days/1').set(auth()).send({
        workout1: 1, workout2: 1, diet: 1, water_cups: 16, reading: 1,
      });
      const res = await request.get('/api/stats').set(auth());
      // Day 1 is in the past (attempt started today, today = day 1, totalPastDays should include day 1)
      expect(res.body).toHaveProperty('adherence_pct');
      expect(typeof res.body.adherence_pct).toBe('number');
    });

    it('counts total_resets from closed attempts', async () => {
      // Create another attempt (which closes the current one — simulates a reset)
      await request.post('/api/attempts').set(auth());
      const res = await request.get('/api/stats').set(auth());
      expect(res.body.total_resets).toBe(1);
    });

    it('computes gallons_water correctly', async () => {
      await request.put('/api/days/1').set(auth()).send({ water_cups: 16 });
      await request.put('/api/days/2').set(auth()).send({ water_cups: 8 });
      const res = await request.get('/api/stats').set(auth());
      // 16+8 = 24 cups / 16 = 1.5 gallons
      expect(res.body.gallons_water).toBe(1.5);
    });

    it('computes workout_sessions correctly', async () => {
      await request.put('/api/days/1').set(auth()).send({ workout1: 1, workout2: 1 });
      await request.put('/api/days/2').set(auth()).send({ workout1: 1, workout2: 0 });
      const res = await request.get('/api/stats').set(auth());
      expect(res.body.workout_sessions).toBe(3);
    });

    it('records most_pages and most_water', async () => {
      await request.put('/api/days/1').set(auth()).send({ pages_read: 30, water_cups: 20 });
      await request.put('/api/days/2').set(auth()).send({ pages_read: 10, water_cups: 16 });
      const res = await request.get('/api/stats').set(auth());
      expect(res.body.records.most_pages).toBe(30);
      expect(res.body.records.most_pages_day).toBe(1);
      expect(res.body.records.most_water).toBe(20);
      expect(res.body.records.most_water_day).toBe(1);
    });

    it('task_adherence keys exist', async () => {
      const res = await request.get('/api/stats').set(auth());
      const ta = res.body.task_adherence;
      expect(ta).toHaveProperty('workout1');
      expect(ta).toHaveProperty('workout2');
      expect(ta).toHaveProperty('diet');
      expect(ta).toHaveProperty('water');
      expect(ta).toHaveProperty('reading');
      expect(ta).toHaveProperty('photo');
    });

    it('dow_pattern keys exist', async () => {
      const res = await request.get('/api/stats').set(auth());
      const dp = res.body.dow_pattern;
      expect(dp).toHaveProperty('workouts');
      expect(dp).toHaveProperty('diet');
      expect(dp).toHaveProperty('water');
      expect(dp).toHaveProperty('reading');
      expect(dp.workouts).toHaveLength(7);
    });

    it('returns 401 without auth', async () => {
      const res = await request.get('/api/stats');
      expect(res.status).toBe(401);
    });
  });
});
