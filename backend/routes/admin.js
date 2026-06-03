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