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