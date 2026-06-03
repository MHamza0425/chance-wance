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