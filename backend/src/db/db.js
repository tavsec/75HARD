'use strict';

const path = require('path');
const Database = require('better-sqlite3');
const { migrate } = require('./schema');

/**
 * Opens (or creates) the SQLite database at {dataDir}/app.db,
 * runs migrations, and returns the better-sqlite3 instance.
 */
function openDatabase(dataDir) {
  const dbPath = path.join(dataDir, 'app.db');
  const db = new Database(dbPath);
  migrate(db);
  return db;
}

module.exports = { openDatabase };
