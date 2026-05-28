'use strict';

const express = require('express');
const cors = require('cors');
const path = require('path');
const errorHandler = require('./middleware/error');

function createApp(db) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Attach db to every request so routes can use req.db
  app.use((req, _res, next) => {
    req.db = db;
    next();
  });

  // Health check — no auth required
  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  // ---- Routes (mounted as they are implemented) ----
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/me', require('./routes/me'));
  app.use('/api/attempts', require('./routes/attempts'));
  app.use('/api/days', require('./routes/days'));
  app.use('/api/bonus-tasks', require('./routes/bonusTasks'));
  app.use('/api/stats', require('./routes/stats'));
  app.use('/api/photos', require('./routes/photos'));

  // Serve React SPA static files in production
  const publicDir = path.join(__dirname, '..', 'public');
  app.use(express.static(publicDir));
  app.get('*', (_req, res) => {
    const indexPath = path.join(publicDir, 'index.html');
    // In test/dev the public dir may not exist — just 404
    const fs = require('fs');
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      res.status(404).json({ error: 'Not found' });
    }
  });

  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
