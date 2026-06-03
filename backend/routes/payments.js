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