'use strict';

const path = require('path');
const fs = require('fs');
const { Router } = require('express');
const requireAuth = require('../middleware/auth');

const router = Router();
router.use(requireAuth);

// GET /api/photos/:userId/:attemptId/:filename
router.get('/:userId/:attemptId/:filename', (req, res) => {
  const requestedUserId = parseInt(req.params.userId, 10);

  // Users can only access their own photos
  if (requestedUserId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  // Sanitize filename — no path traversal
  const filename = path.basename(req.params.filename);
  const attemptId = req.params.attemptId;

  const dataDir = process.env.DATA_DIR || './data';
  const filePath = path.join(dataDir, 'photos', String(requestedUserId), attemptId, filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Photo not found' });
  }

  res.sendFile(filePath);
});

module.exports = router;
