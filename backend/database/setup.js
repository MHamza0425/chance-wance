const sqlite3  = require('sqlite3').verbose();
const bcryptjs = require('bcryptjs');
require('dotenv').config();

const dbPath = process.env.DATABASE_PATH || './database/chance_wance.db';
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(
    'CREATE TABLE IF NOT EXISTS users (' +
    '  id INTEGER PRIMARY KEY AUTOINCREMENT,' +
    '  username TEXT UNIQUE NOT NULL,' +
    '  email TEXT UNIQUE NOT NULL,' +
    '  password TEXT NOT NULL,' +
    '  phone TEXT,' +
    '  full_name TEXT,' +
    '  city TEXT,' +
    '  address TEXT,' +
    '  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,' +
    '  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP' +
    ')'
  );

  db.run(
    'CREATE TABLE IF NOT EXISTS admins (' +
    '  id INTEGER PRIMARY KEY AUTOINCREMENT,' +
    '  username TEXT UNIQUE NOT NULL,' +
    '  password TEXT NOT NULL,' +
    '  email TEXT,' +
    '  created_at DATETIME DEFAULT CURRENT_TIMESTAMP' +
    ')'
  );

  db.run(
    'CREATE TABLE IF NOT EXISTS payments (' +
    '  id INTEGER PRIMARY KEY AUTOINCREMENT,' +
    '  user_id INTEGER NOT NULL,' +
    '  amount REAL NOT NULL,' +
    '  token_quantity INTEGER NOT NULL,' +
    '  payment_method TEXT,' +
    '  transaction_id TEXT,' +
    '  sender_number TEXT,' +
    '  screenshot_url TEXT,' +
    '  status TEXT DEFAULT ' + "'pending'," +
    '  admin_remarks TEXT,' +
    '  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,' +
    '  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,' +
    '  approved_at DATETIME,' +
    '  FOREIGN KEY (user_id) REFERENCES users(id)' +
    ')'
  );

  db.run(
    'CREATE TABLE IF NOT EXISTS tokens (' +
    '  id INTEGER PRIMARY KEY AUTOINCREMENT,' +
    '  token_number TEXT UNIQUE NOT NULL,' +
    '  user_id INTEGER NOT NULL,' +
    '  payment_id INTEGER,' +
    '  draw_id INTEGER,' +
    '  is_winner INTEGER DEFAULT 0,' +
    '  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,' +
    '  FOREIGN KEY (user_id) REFERENCES users(id),' +
    '  FOREIGN KEY (payment_id) REFERENCES payments(id),' +
    '  FOREIGN KEY (draw_id) REFERENCES draws(id)' +
    ')'
  );

  db.run(
    'CREATE TABLE IF NOT EXISTS draws (' +
    '  id INTEGER PRIMARY KEY AUTOINCREMENT,' +
    '  title TEXT NOT NULL,' +
    '  prize_name TEXT NOT NULL,' +
    '  prize_image TEXT,' +
    '  prize_specs TEXT,' +
    '  category TEXT,' +
    '  total_tokens INTEGER DEFAULT 40,' +
    '  token_price REAL DEFAULT 100,' +
    '  draw_date DATETIME,' +
    '  is_active INTEGER DEFAULT 1,' +
    '  is_completed INTEGER DEFAULT 0,' +
    '  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,' +
    '  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP' +
    ')'
  );

  db.run(
    'CREATE TABLE IF NOT EXISTS winners (' +
    '  id INTEGER PRIMARY KEY AUTOINCREMENT,' +
    '  draw_id INTEGER NOT NULL,' +
    '  token_id INTEGER NOT NULL,' +
    '  user_id INTEGER NOT NULL,' +
    '  winner_photo TEXT,' +
    '  announcement_text TEXT,' +
    '  is_announced INTEGER DEFAULT 0,' +
    '  announced_date DATETIME,' +
    '  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,' +
    '  FOREIGN KEY (draw_id) REFERENCES draws(id),' +
    '  FOREIGN KEY (token_id) REFERENCES tokens(id),' +
    '  FOREIGN KEY (user_id) REFERENCES users(id)' +
    ')'
  );

  db.run(
    'CREATE TABLE IF NOT EXISTS announcements (' +
    '  id INTEGER PRIMARY KEY AUTOINCREMENT,' +
    '  title TEXT,' +
    '  content TEXT,' +
    '  created_at DATETIME DEFAULT CURRENT_TIMESTAMP' +
    ')'
  );

  db.run(
    'CREATE TABLE IF NOT EXISTS banners (' +
    '  id INTEGER PRIMARY KEY AUTOINCREMENT,' +
    '  title TEXT,' +
    '  image_url TEXT,' +
    '  link TEXT,' +
    '  created_at DATETIME DEFAULT CURRENT_TIMESTAMP' +
    ')'
  );

  const hashedPassword = bcryptjs.hashSync('admin123', 10);
  db.run(
    'INSERT OR IGNORE INTO admins (username, password, email) VALUES (?, ?, ?)',
    ['admin', hashedPassword, 'admin@chancewance.com'],
    (err) => { if (err) console.error('Error seeding admin:', err); else console.log('Admin account seeded'); }
  );

  db.run(
    'INSERT OR IGNORE INTO draws (title, prize_name, prize_specs, category, total_tokens, token_price, draw_date, is_active, is_completed) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ['Redmi 13C Lucky Draw', 'Redmi 13C', '4GB RAM + 128GB Storage', 'mobile', 40, 100, new Date(Date.now() + 7*24*60*60*1000), 1, 0],
    (err) => { if (err) console.error('Error seeding draw:', err); else console.log('Default draw seeded'); }
  );

  console.log('');
  console.log('Database initialized successfully');
  console.log('Admin account: admin / admin123');
  console.log('Default draw created');
  console.log('');
  db.close();
});