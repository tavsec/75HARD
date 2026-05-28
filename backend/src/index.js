'use strict';

require('dotenv').config();
const path = require('path');
const fs = require('fs');
const { openDatabase } = require('./db/db');
const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = openDatabase(DATA_DIR);
const app = createApp(db);

app.listen(PORT, () => {
  console.log(`75HARD backend listening on port ${PORT}`);
});
