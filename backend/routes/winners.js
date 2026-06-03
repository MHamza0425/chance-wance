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