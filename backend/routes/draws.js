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