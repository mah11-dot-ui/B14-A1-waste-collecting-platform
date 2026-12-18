/**
 * Vercel serverless entry point.
 * Every request is rewritten here (see vercel.json); the Express app handles
 * routing and connects to MongoDB per request (cached between invocations).
 */
require('dotenv').config();
const app = require('../src/app');

module.exports = (req, res) => app(req, res);
