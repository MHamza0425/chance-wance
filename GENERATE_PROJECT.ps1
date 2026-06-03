# Chance Wance - Complete Project Generator
# FIXED: Backtick/template-literal escaping corrected

param(
    [string]$TargetPath = (Get-Location).Path
)

$ErrorActionPreference = 'Continue'

Write-Host ""
Write-Host "================================================" -ForegroundColor Green
Write-Host "CHANCE WANCE - Project Generator" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host ""

# Helper function to write files WITHOUT BOM
function Write-FileBOM {
    param(
        [string]$Path,
        [string]$Content
    )
    $encoding = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($Path, $Content, $encoding)
}

# Check Node.js
Write-Host "[INFO] Checking Node.js..." -ForegroundColor Cyan
$node = Get-Command node -ErrorAction SilentlyContinue
if ($null -eq $node) {
    Write-Host "[ERROR] Node.js not found. Download from https://nodejs.org/" -ForegroundColor Red
    exit 1
}
Write-Host "[SUCCESS] Node.js found" -ForegroundColor Green

# Create directories
Write-Host "[INFO] Creating folder structure..." -ForegroundColor Cyan
$dirs = @(
    "backend",
    "backend/database",
    "backend/middleware",
    "backend/routes",
    "backend/uploads/payments",
    "backend/uploads/winners",
    "frontend/public",
    "frontend/src",
    "frontend/src/components",
    "frontend/src/pages",
    "frontend/src/pages/auth",
    "frontend/src/pages/user",
    "frontend/src/pages/admin"
)
foreach ($dir in $dirs) {
    $fullPath = Join-Path $TargetPath $dir
    if (-not (Test-Path $fullPath)) {
        New-Item -ItemType Directory -Path $fullPath -Force | Out-Null
        Write-Host "[SUCCESS] Created: $dir" -ForegroundColor Green
    }
}

# ── backend/package.json ─────────────────────────────────────────────────────
$backendPackage = @"
{
  "name": "chance-wance-backend",
  "version": "1.0.0",
  "description": "Chance Wance Lucky Draw Platform - Backend API",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "setup-db": "node database/setup.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "sqlite3": "^5.1.6",
    "bcryptjs": "^2.4.3",
    "jsonwebtoken": "^9.0.2",
    "dotenv": "^16.3.1",
    "cors": "^2.8.5",
    "multer": "^1.4.5-lts.1",
    "express-validator": "^7.0.0",
    "uuid": "^9.0.0"
  },
  "devDependencies": {
    "nodemon": "^3.0.1"
  }
}
"@
Write-FileBOM -Path "$TargetPath/backend/package.json" -Content $backendPackage
Write-Host "[SUCCESS] Created: backend/package.json" -ForegroundColor Green

# ── backend/server.js ────────────────────────────────────────────────────────
$serverCode = @"
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const path = require('path');

const authRoutes    = require('./routes/auth');
const tokenRoutes   = require('./routes/tokens');
const paymentRoutes = require('./routes/payments');
const drawRoutes    = require('./routes/draws');
const winnerRoutes  = require('./routes/winners');
const userRoutes    = require('./routes/users');
const adminRoutes   = require('./routes/admin');

const app  = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/public',  express.static(path.join(__dirname, 'public')));

app.get('/api/health', (req, res) => res.json({ status: 'Server is running' }));

app.use('/api/auth',     authRoutes);
app.use('/api/tokens',   tokenRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/draws',    drawRoutes);
app.use('/api/winners',  winnerRoutes);
app.use('/api/users',    userRoutes);
app.use('/api/admin',    adminRoutes);

app.use((req, res) => res.status(404).json({ error: 'Endpoint not found' }));
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Server error' }); });

app.listen(PORT, () => {
  console.log('');
  console.log('========================================');
  console.log('CHANCE WANCE Server Starting');
  console.log('========================================');
  console.log('');
  console.log('Server running on http://localhost:' + PORT);
  console.log('API available at http://localhost:' + PORT + '/api');
  console.log('Environment: ' + process.env.NODE_ENV);
  console.log('');
  console.log('Press Ctrl+C to stop');
});

module.exports = app;
"@
Write-FileBOM -Path "$TargetPath/backend/server.js" -Content $serverCode
Write-Host "[SUCCESS] Created: backend/server.js" -ForegroundColor Green

# ── backend/.env ─────────────────────────────────────────────────────────────
$envContent = @"
PORT=5000
NODE_ENV=development
JWT_SECRET=chance_wance_super_secret_key_change_in_production_2024
DATABASE_PATH=./database/chance_wance.db
CORS_ORIGIN=http://localhost:3000
EASYPAISA_NUMBER=03001234567
JAZZCASH_NUMBER=03009876543
TOKEN_PRICE=100
MAX_TOKENS_PER_USER=3
TOTAL_TOKENS=40
"@
Write-FileBOM -Path "$TargetPath/backend/.env"         -Content $envContent
Write-FileBOM -Path "$TargetPath/backend/.env.example" -Content $envContent
Write-Host "[SUCCESS] Created: backend/.env + .env.example" -ForegroundColor Green

# ── backend/.gitignore ───────────────────────────────────────────────────────
$gitIgnoreContent = @"
node_modules/
.env
.DS_Store
*.log
npm-debug.log*
database/*.db
database/*.db-journal
uploads/
!uploads/.gitkeep
.vscode/
.idea/
"@
Write-FileBOM -Path "$TargetPath/backend/.gitignore" -Content $gitIgnoreContent
Write-Host "[SUCCESS] Created: backend/.gitignore" -ForegroundColor Green

# ── backend/database/db.js ───────────────────────────────────────────────────
$dbCode = @"
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

const dbPath = process.env.DATABASE_PATH || './database/chance_wance.db';
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) { console.error('Error opening database:', err); process.exit(1); }
});

db.run('PRAGMA foreign_keys = ON');
module.exports = db;
"@
Write-FileBOM -Path "$TargetPath/backend/database/db.js" -Content $dbCode
Write-Host "[SUCCESS] Created: backend/database/db.js" -ForegroundColor Green

# ── backend/database/setup.js ────────────────────────────────────────────────
# NOTE: JS template literals (backticks) replaced with string concatenation
# to avoid PowerShell heredoc escaping issues.
$setupCode = @"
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
"@
Write-FileBOM -Path "$TargetPath/backend/database/setup.js" -Content $setupCode
Write-Host "[SUCCESS] Created: backend/database/setup.js" -ForegroundColor Green

# ── backend/middleware/auth.js ───────────────────────────────────────────────
$authMiddlewareCode = @"
const jwt      = require('jsonwebtoken');
const bcryptjs = require('bcryptjs');
const db       = require('../database/db');

const JWT_SECRET = process.env.JWT_SECRET || 'chance_wance_secret_key_2024';

function generateToken(userId) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '30d' });
}

function verifyToken(token) {
  try { return jwt.verify(token, JWT_SECRET); }
  catch (err) { return null; }
}

function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  const decoded = verifyToken(token);
  if (!decoded) return res.status(401).json({ error: 'Invalid or expired token' });
  req.userId = decoded.userId;
  next();
}

function adminMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  const decoded = verifyToken(token);
  if (!decoded) return res.status(401).json({ error: 'Invalid or expired token' });
  db.get('SELECT id FROM admins WHERE id = ?', [decoded.userId], (err, row) => {
    if (err || !row) return res.status(403).json({ error: 'Admin access required' });
    req.userId = decoded.userId;
    next();
  });
}

module.exports = { generateToken, verifyToken, authMiddleware, adminMiddleware };
"@
Write-FileBOM -Path "$TargetPath/backend/middleware/auth.js" -Content $authMiddlewareCode
Write-Host "[SUCCESS] Created: backend/middleware/auth.js" -ForegroundColor Green

# ── backend/routes/auth.js ───────────────────────────────────────────────────
$authRoutesCode = @"
const express  = require('express');
const bcryptjs = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const db = require('../database/db');
const { generateToken, authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.post('/register', [
  body('username').isLength({ min: 3 }),
  body('email').isEmail(),
  body('password').isLength({ min: 6 }),
  body('phone').notEmpty(),
  body('full_name').notEmpty()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { username, email, password, phone, full_name, city } = req.body;
  const hashedPassword = bcryptjs.hashSync(password, 10);

  db.run(
    'INSERT INTO users (username, email, password, phone, full_name, city) VALUES (?, ?, ?, ?, ?, ?)',
    [username, email, hashedPassword, phone, full_name, city || ''],
    function(err) {
      if (err) return res.status(400).json({ error: 'User already exists' });
      const token = generateToken(this.lastID);
      res.status(201).json({ message: 'User registered', token });
    }
  );
});

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
    if (err || !user) return res.status(400).json({ error: 'Invalid credentials' });
    const validPassword = bcryptjs.compareSync(password, user.password);
    if (!validPassword) return res.status(400).json({ error: 'Invalid credentials' });
    const token = generateToken(user.id);
    res.json({ token, user: { id: user.id, username, email: user.email, phone: user.phone } });
  });
});

router.get('/me', authMiddleware, (req, res) => {
  db.get('SELECT * FROM users WHERE id = ?', [req.userId], (err, user) => {
    if (err || !user) return res.status(404).json({ error: 'User not found' });
    res.json({ user });
  });
});

module.exports = router;
"@
Write-FileBOM -Path "$TargetPath/backend/routes/auth.js" -Content $authRoutesCode
Write-Host "[SUCCESS] Created: backend/routes/auth.js" -ForegroundColor Green

# ── backend/routes/tokens.js ─────────────────────────────────────────────────
# FIXED: template literal replaced with string concatenation
$tokensRoutesCode = @"
const express = require('express');
const db = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

function generateTokenNumber(drawId) {
  var now   = new Date();
  var month = String(now.getMonth() + 1).padStart(2, '0');
  var year  = String(now.getFullYear()).slice(-2);
  return 'CW-' + month + year + '-' + String(drawId).padStart(3, '0');
}

router.post('/generate', authMiddleware, (req, res) => {
  const { payment_id } = req.body;

  db.get('SELECT * FROM payments WHERE id = ? AND user_id = ? AND status = ?',
    [payment_id, req.userId, 'approved'],
    (err, payment) => {
      if (err || !payment) return res.status(400).json({ error: 'Payment not approved' });

      db.get('SELECT * FROM draws WHERE is_active = 1 LIMIT 1', (err, draw) => {
        if (err || !draw) return res.status(400).json({ error: 'No active draw' });

        const tokens = [];
        for (let i = 0; i < payment.token_quantity; i++) {
          const tokenNumber = generateTokenNumber(draw.id);
          db.run(
            'INSERT INTO tokens (token_number, user_id, payment_id, draw_id) VALUES (?, ?, ?, ?)',
            [tokenNumber, req.userId, payment_id, draw.id],
            (err) => { if (!err) tokens.push(tokenNumber); }
          );
        }
        res.json({ message: 'Tokens generated', tokens });
      });
    }
  );
});

router.get('/my-tokens', authMiddleware, (req, res) => {
  db.all(
    'SELECT t.*, d.title, d.prize_name FROM tokens t LEFT JOIN draws d ON t.draw_id = d.id WHERE t.user_id = ?',
    [req.userId],
    (err, tokens) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ tokens });
    }
  );
});

module.exports = router;
"@
Write-FileBOM -Path "$TargetPath/backend/routes/tokens.js" -Content $tokensRoutesCode
Write-Host "[SUCCESS] Created: backend/routes/tokens.js" -ForegroundColor Green

# ── backend/routes/draws.js ──────────────────────────────────────────────────
$drawsRoutesCode = @"
const express = require('express');
const db = require('../database/db');

const router = express.Router();

router.get('/current', (req, res) => {
  db.get('SELECT * FROM draws WHERE is_active = 1 AND is_completed = 0 LIMIT 1', (err, draw) => {
    if (err || !draw) return res.status(404).json({ error: 'No active draw' });
    db.get('SELECT COUNT(*) as count FROM tokens WHERE draw_id = ?', [draw.id], (err, result) => {
      draw.tokens_sold      = result.count;
      draw.tokens_remaining = draw.total_tokens - draw.tokens_sold;
      draw.is_sold_out      = draw.tokens_remaining <= 0;
      res.json({ draw });
    });
  });
});

router.get('/all', (req, res) => {
  db.all('SELECT * FROM draws', (err, draws) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ draws });
  });
});

router.get('/:id', (req, res) => {
  db.get('SELECT * FROM draws WHERE id = ?', [req.params.id], (err, draw) => {
    if (err || !draw) return res.status(404).json({ error: 'Draw not found' });
    res.json({ draw });
  });
});

module.exports = router;
"@
Write-FileBOM -Path "$TargetPath/backend/routes/draws.js" -Content $drawsRoutesCode
Write-Host "[SUCCESS] Created: backend/routes/draws.js" -ForegroundColor Green

# ── backend/routes/payments.js ───────────────────────────────────────────────
$paymentsRoutesCode = @"
const express = require('express');
const multer  = require('multer');
const path    = require('path');
const db      = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

const storage = multer.diskStorage({
  destination: 'uploads/payments',
  filename: (req, file, cb) => {
    cb(null, 'payment_' + Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

router.post('/submit', authMiddleware, upload.single('screenshot'), (req, res) => {
  const { token_quantity, transaction_id, sender_number } = req.body;
  const amount = token_quantity * (process.env.TOKEN_PRICE || 100);

  db.run(
    'INSERT INTO payments (user_id, amount, token_quantity, transaction_id, sender_number, screenshot_url, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [req.userId, amount, token_quantity, transaction_id, sender_number,
      req.file ? '/uploads/payments/' + req.file.filename : null, 'pending'],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ message: 'Payment submitted', payment_id: this.lastID, amount, token_quantity, status: 'pending' });
    }
  );
});

router.get('/history', authMiddleware, (req, res) => {
  db.all('SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC', [req.userId], (err, payments) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ payments });
  });
});

module.exports = router;
"@
Write-FileBOM -Path "$TargetPath/backend/routes/payments.js" -Content $paymentsRoutesCode
Write-Host "[SUCCESS] Created: backend/routes/payments.js" -ForegroundColor Green

# ── backend/routes/winners.js ────────────────────────────────────────────────
$winnersRoutesCode = @"
const express = require('express');
const db = require('../database/db');

const router = express.Router();

router.get('/all', (req, res) => {
  db.all(
    'SELECT w.*, u.full_name, u.city, u.phone, t.token_number, d.title, d.prize_name ' +
    'FROM winners w ' +
    'LEFT JOIN users u  ON w.user_id  = u.id ' +
    'LEFT JOIN tokens t ON w.token_id = t.id ' +
    'LEFT JOIN draws d  ON w.draw_id  = d.id ' +
    'WHERE w.is_announced = 1 ORDER BY w.announced_date DESC',
    (err, winners) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ winners });
    }
  );
});

router.get('/:id', (req, res) => {
  db.get(
    'SELECT w.*, u.full_name, t.token_number FROM winners w ' +
    'LEFT JOIN users u  ON w.user_id  = u.id ' +
    'LEFT JOIN tokens t ON w.token_id = t.id WHERE w.id = ?',
    [req.params.id],
    (err, winner) => {
      if (err || !winner) return res.status(404).json({ error: 'Winner not found' });
      res.json({ winner });
    }
  );
});

module.exports = router;
"@
Write-FileBOM -Path "$TargetPath/backend/routes/winners.js" -Content $winnersRoutesCode
Write-Host "[SUCCESS] Created: backend/routes/winners.js" -ForegroundColor Green

# ── backend/routes/users.js ──────────────────────────────────────────────────
$usersRoutesCode = @"
const express = require('express');
const db = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.get('/profile', authMiddleware, (req, res) => {
  db.get('SELECT * FROM users WHERE id = ?', [req.userId], (err, user) => {
    if (err || !user) return res.status(404).json({ error: 'User not found' });
    res.json({ user });
  });
});

router.get('/dashboard/stats', authMiddleware, (req, res) => {
  db.all('SELECT COUNT(*) as total_payments, SUM(amount) as total_spent FROM payments WHERE user_id = ? AND status = ?',
    [req.userId, 'approved'], (err, payments) => {
    db.get('SELECT COUNT(*) as total_tokens FROM tokens WHERE user_id = ?', [req.userId], (err, tokens) => {
      db.get('SELECT COUNT(*) as pending_payments FROM payments WHERE user_id = ? AND status = ?',
        [req.userId, 'pending'], (err, pending) => {
        res.json({ stats: {
          total_payments:   payments[0] && payments[0].total_payments   || 0,
          total_tokens:     tokens      && tokens.total_tokens          || 0,
          total_spent:      payments[0] && payments[0].total_spent      || 0,
          pending_payments: pending     && pending.pending_payments     || 0
        }});
      });
    });
  });
});

module.exports = router;
"@
Write-FileBOM -Path "$TargetPath/backend/routes/users.js" -Content $usersRoutesCode
Write-Host "[SUCCESS] Created: backend/routes/users.js" -ForegroundColor Green

# ── backend/routes/admin.js ──────────────────────────────────────────────────
$adminRoutesCode = @"
const express  = require('express');
const bcryptjs = require('bcryptjs');
const db       = require('../database/db');
const { generateToken, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  db.get('SELECT * FROM admins WHERE username = ?', [username], (err, admin) => {
    if (err || !admin) return res.status(400).json({ error: 'Invalid credentials' });
    const validPassword = bcryptjs.compareSync(password, admin.password);
    if (!validPassword) return res.status(400).json({ error: 'Invalid credentials' });
    const token = generateToken(admin.id);
    res.json({ message: 'Admin login successful', token });
  });
});

router.get('/dashboard/stats', adminMiddleware, (req, res) => {
  db.all('SELECT COUNT(*) as total_users FROM users', (err, users) => {
    db.get('SELECT COUNT(*) as total_tokens FROM tokens', (err, tokens) => {
      db.get('SELECT SUM(amount) as total_revenue FROM payments WHERE status = ?', ['approved'], (err, revenue) => {
        db.get('SELECT COUNT(*) as pending_payments FROM payments WHERE status = ?', ['pending'], (err, pending) => {
          res.json({ stats: {
            total_users:      users[0]  && users[0].total_users       || 0,
            total_tokens:     tokens    && tokens.total_tokens         || 0,
            total_revenue:    revenue   && revenue.total_revenue       || 0,
            pending_payments: pending   && pending.pending_payments    || 0
          }});
        });
      });
    });
  });
});

router.get('/payments/requests', adminMiddleware, (req, res) => {
  db.all(
    'SELECT p.*, u.full_name, u.phone, u.city FROM payments p LEFT JOIN users u ON p.user_id = u.id WHERE p.status = ? ORDER BY p.created_at DESC',
    ['pending'],
    (err, payments) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ payments });
    }
  );
});

router.post('/payments/:id/approve', adminMiddleware, (req, res) => {
  db.run('UPDATE payments SET status = ?, approved_at = CURRENT_TIMESTAMP WHERE id = ?',
    ['approved', req.params.id],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: 'Payment approved' });
    }
  );
});

module.exports = router;
"@
Write-FileBOM -Path "$TargetPath/backend/routes/admin.js" -Content $adminRoutesCode
Write-Host "[SUCCESS] Created: backend/routes/admin.js" -ForegroundColor Green

# ── frontend/package.json ────────────────────────────────────────────────────
$frontendPackage = @"
{
  "name": "chance-wance-frontend",
  "version": "1.0.0",
  "private": true,
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "axios": "^1.6.0",
    "react-scripts": "5.0.1"
  },
  "devDependencies": {
    "autoprefixer": "^10.4.16",
    "postcss": "^8.4.32",
    "tailwindcss": "^3.3.6"
  },
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build",
    "test": "react-scripts test",
    "eject": "react-scripts eject"
  },
  "eslintConfig": { "extends": ["react-app"] },
  "browserslist": {
    "production": [">0.2%", "not dead", "not op_mini all"],
    "development": ["last 1 chrome version", "last 1 firefox version", "last 1 safari version"]
  }
}
"@
Write-FileBOM -Path "$TargetPath/frontend/package.json" -Content $frontendPackage
Write-Host "[SUCCESS] Created: frontend/package.json" -ForegroundColor Green

# ── frontend/public/index.html ───────────────────────────────────────────────
$frontendHtml = @"
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Chance Wance - Buy Token and Change Your Luck</title>
</head>
<body style="background-color:#111827;color:#ffffff;">
    <noscript>You need to enable JavaScript to run this app.</noscript>
    <div id="root"></div>
</body>
</html>
"@
Write-FileBOM -Path "$TargetPath/frontend/public/index.html" -Content $frontendHtml
Write-Host "[SUCCESS] Created: frontend/public/index.html" -ForegroundColor Green

# ── frontend/src/index.js ────────────────────────────────────────────────────
$frontendIndexJs = @"
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
"@
Write-FileBOM -Path "$TargetPath/frontend/src/index.js" -Content $frontendIndexJs
Write-Host "[SUCCESS] Created: frontend/src/index.js" -ForegroundColor Green

# ── frontend/src/index.css ───────────────────────────────────────────────────
$frontendIndexCss = @"
@tailwind base;
@tailwind components;
@tailwind utilities;

* { margin: 0; padding: 0; box-sizing: border-box; }

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
"@
Write-FileBOM -Path "$TargetPath/frontend/src/index.css" -Content $frontendIndexCss
Write-Host "[SUCCESS] Created: frontend/src/index.css" -ForegroundColor Green

# ── frontend/src/App.js ──────────────────────────────────────────────────────
$appJs = @"
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('userToken');
    if (token) setUser({ token });
  }, []);

  return (
    <Router>
      <div style={{ background: '#111827', color: '#fff', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <nav style={{ background: '#000', borderBottom: '2px solid #10b981', padding: '1rem 2rem' }}>
          <h1 style={{ color: '#10b981' }}>Chance Wance</h1>
        </nav>
        <main style={{ flex: 1, padding: '2rem' }}>
          <h1>Welcome to Chance Wance Lucky Draw Platform</h1>
          <p>Frontend is ready. Backend API runs on http://localhost:5000</p>
          {user ? (
            <button onClick={() => { localStorage.removeItem('userToken'); setUser(null); }}>Logout</button>
          ) : (
            <button onClick={() => { localStorage.setItem('userToken', 'demo-token'); setUser({ token: 'demo-token' }); }}>Login</button>
          )}
        </main>
        <footer style={{ background: '#000', borderTop: '2px solid #10b981', padding: '2rem', textAlign: 'center', color: '#999' }}>
          <p>2024 Chance Wance. All rights reserved.</p>
        </footer>
      </div>
    </Router>
  );
}

export default App;
"@
Write-FileBOM -Path "$TargetPath/frontend/src/App.js" -Content $appJs
Write-Host "[SUCCESS] Created: frontend/src/App.js" -ForegroundColor Green

# ── frontend/.env ────────────────────────────────────────────────────────────
Write-FileBOM -Path "$TargetPath/frontend/.env" -Content "REACT_APP_API_URL=http://localhost:5000/api"
Write-Host "[SUCCESS] Created: frontend/.env" -ForegroundColor Green

# ── frontend/.gitignore ──────────────────────────────────────────────────────
$frontendGitIgnore = @"
node_modules/
.env
.DS_Store
*.log
build/
.vscode/
"@
Write-FileBOM -Path "$TargetPath/frontend/.gitignore" -Content $frontendGitIgnore
Write-Host "[SUCCESS] Created: frontend/.gitignore" -ForegroundColor Green

# ── frontend/tailwind.config.js ──────────────────────────────────────────────
$tailwindConfig = @"
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: { extend: { colors: { primary: '#10b981', secondary: '#1f2937' } } },
  plugins: [],
}
"@
Write-FileBOM -Path "$TargetPath/frontend/tailwind.config.js" -Content $tailwindConfig
Write-Host "[SUCCESS] Created: frontend/tailwind.config.js" -ForegroundColor Green

# ── frontend/postcss.config.js ───────────────────────────────────────────────
$postcssConfig = @"
module.exports = { plugins: { tailwindcss: {}, autoprefixer: {} } }
"@
Write-FileBOM -Path "$TargetPath/frontend/postcss.config.js" -Content $postcssConfig
Write-Host "[SUCCESS] Created: frontend/postcss.config.js" -ForegroundColor Green

# ── README.md ────────────────────────────────────────────────────────────────
$readmeContent = @"
# Chance Wance - Lucky Draw Platform

Full-stack application for managing lucky draws and token-based raffles.

## Quick Start

1. Run install script:   .\install.ps1
2. Start backend:        .\start-backend.ps1
3. Start frontend:       .\start-frontend.ps1  (new terminal)

## Technologies

- Backend:  Node.js, Express, SQLite
- Frontend: React, Tailwind CSS
- Auth:     JWT + bcrypt
- Database: SQLite (local)

## Default Admin

- Username: admin
- Password: admin123

## Ports

- Frontend: http://localhost:3000
- Backend:  http://localhost:5000
- API:      http://localhost:5000/api
"@
Write-FileBOM -Path "$TargetPath/README.md" -Content $readmeContent
Write-Host "[SUCCESS] Created: README.md" -ForegroundColor Green

Write-Host ""
Write-Host "================================================" -ForegroundColor Green
Write-Host "PROJECT GENERATION COMPLETED!" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Run: .\install.ps1" -ForegroundColor White
Write-Host "  2. Run: .\start-backend.ps1" -ForegroundColor White
Write-Host "  3. Run: .\start-frontend.ps1  (new terminal)" -ForegroundColor White
Write-Host ""