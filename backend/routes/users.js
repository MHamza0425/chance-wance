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