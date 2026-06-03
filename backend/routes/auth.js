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