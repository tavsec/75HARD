'use strict';

const path = require('path');
const multer = require('multer');

/**
 * Returns a multer instance configured to store photos under
 * {DATA_DIR}/photos/{userId}/{attemptId}/ with filename day_{n}.{ext}
 *
 * req.photoDestDir and req.photoFilename must be set before this middleware runs.
 * Routes set these on req before invoking upload.single('photo').
 */
function createUpload() {
  const storage = multer.diskStorage({
    destination(req, file, cb) {
      const fs = require('fs');
      const dest = req.photoDestDir;
      fs.mkdirSync(dest, { recursive: true });
      cb(null, dest);
    },
    filename(req, file, cb) {
      const ext = path.extname(file.originalname) || '.jpg';
      cb(null, req.photoFilename + ext);
    },
  });

  const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  };

  return multer({ storage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } });
}

module.exports = { createUpload };
