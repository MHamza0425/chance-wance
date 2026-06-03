const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

const dbPath = process.env.DATABASE_PATH || './database/chance_wance.db';
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) { console.error('Error opening database:', err); process.exit(1); }
});

db.run('PRAGMA foreign_keys = ON');
module.exports = db;