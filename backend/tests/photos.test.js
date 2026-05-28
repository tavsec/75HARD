'use strict';

const supertest = require('supertest');
const path = require('path');
const fs = require('fs');
const { createTestDb, createTestApp, registerUser } = require('./helpers');

describe('Photos routes', () => {
  let request, accessToken, userId;

  beforeEach(async () => {
    const db = createTestDb();
    request = supertest(createTestApp(db));
    const body = await registerUser(request);
    accessToken = body.accessToken;
    userId = body.user.id;
  });

  function auth() {
    return { Authorization: `Bearer ${accessToken}` };
  }

  describe('GET /api/photos/:userId/:attemptId/:filename', () => {
    it('returns 401 without auth', async () => {
      const res = await request.get('/api/photos/1/1/day_1.jpg');
      expect(res.status).toBe(401);
    });

    it('returns 403 when accessing another user\'s photo', async () => {
      // Create a file belonging to userId=999
      const dir = path.join('/tmp/75hard-test', 'photos', '999', '1');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'day_1.jpg'), 'fake-image-data');

      const res = await request
        .get('/api/photos/999/1/day_1.jpg')
        .set(auth());
      expect(res.status).toBe(403);
    });

    it('returns 404 when file does not exist', async () => {
      const res = await request
        .get(`/api/photos/${userId}/1/day_999.jpg`)
        .set(auth());
      expect(res.status).toBe(404);
    });

    it('serves a file that exists for the authenticated user', async () => {
      const dir = path.join('/tmp/75hard-test', 'photos', String(userId), '1');
      fs.mkdirSync(dir, { recursive: true });
      const imgPath = path.join(dir, 'day_1.jpg');
      fs.writeFileSync(imgPath, 'fake-image-data');

      const res = await request
        .get(`/api/photos/${userId}/1/day_1.jpg`)
        .set(auth());
      expect(res.status).toBe(200);

      fs.unlinkSync(imgPath);
    });
  });
});
