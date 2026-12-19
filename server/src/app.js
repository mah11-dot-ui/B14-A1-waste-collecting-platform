const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./config/db');

const authRoutes = require('./routes/auth');
const categoryRoutes = require('./routes/categories');
const areaRoutes = require('./routes/areas');
const operatorRoutes = require('./routes/operators');
const requestRoutes = require('./routes/requests');
const paymentRoutes = require('./routes/payments');
const recyclingRoutes = require('./routes/recycling');
const notificationRoutes = require('./routes/notifications');
const statsRoutes = require('./routes/stats');
const aiRoutes = require('./routes/ai');
const uploadRoutes = require('./routes/upload');

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : true,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Stateless endpoints - mounted before the database middleware so they never
// wait for a Mongo connection (important on serverless cold starts).
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'EcoCollect API', time: new Date().toISOString() }));
app.use('/api/ai', aiRoutes);

// Connect lazily per request: works for long-running servers and for
// serverless functions (the connection is cached between invocations).
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('Database connection failed:', err.message);
    err.status = 503;
    next(err);
  }
});

const uploadsDir = path.join(__dirname, '..', 'uploads');
try {
  fs.mkdirSync(uploadsDir, { recursive: true });
} catch (err) {
  // Serverless platforms (e.g. Vercel) have a read-only filesystem.
  console.warn('Uploads directory is not writable:', err.message);
}
app.use('/uploads', express.static(uploadsDir));

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/areas', areaRoutes);
app.use('/api/operators', operatorRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/recycling', recyclingRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/upload', uploadRoutes);

app.use((req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` }));

// Central error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('API error:', err.message);
  if (err.name === 'ValidationError') {
    const errors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    return res.status(400).json({ message: 'Validation failed.', errors });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ message: `A record with this ${field} already exists.` });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid value for ${err.path}.` });
  }
  res.status(err.status || 500).json({ message: err.message || 'Internal server error.' });
});

module.exports = app;
