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