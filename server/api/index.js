/**
 * Vercel serverless entry point.
 * Every request is rewritten here (see vercel.json); the Express app handles routing.
 */
require('dotenv').config();
const app = require('../src/app');
const { connectDB } = require('../src/config/db');

module.exports = async (req, res) => {
  try {
    await connectDB();
  } catch (err) {
    console.error('Database connection failed:', err.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ message: 'Database is unavailable. Please try again later.' }));
  }
  return app(req, res);
};
