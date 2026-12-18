/**
 * Local development / long-running server entry.
 * The Express app itself lives in ./app (also used by the Vercel function in api/index.js).
 */
require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');
const { connectDB } = require('./config/db');

const PORT = process.env.PORT || 5000;

// On serverless hosts (Vercel) the exported app is invoked directly - never listen there.
if (!process.env.VERCEL) {
  (async () => {
    try {
      await connectDB();
      const server = app.listen(PORT, () => console.log(`🚀 EcoCollect API running on http://localhost:${PORT}`));

      // Release the embedded MongoDB lock cleanly on exit.
      let shuttingDown = false;
      const shutdown = async (signal) => {
        if (shuttingDown) return;
        shuttingDown = true;
        console.log(`\n${signal} received - shutting down...`);
        server.close();
        try {
          await mongoose.connection.close();
          if (global.__MEMORY_MONGO__) await global.__MEMORY_MONGO__.stop();
        } catch (err) {
          console.error('Shutdown error:', err.message);
        }
        process.exit(0);
      };
      process.on('SIGINT', () => shutdown('SIGINT'));
      process.on('SIGTERM', () => shutdown('SIGTERM'));
      process.on('SIGHUP', () => shutdown('SIGHUP'));
    } catch (err) {
      console.error('Failed to start server:', err);
      process.exit(1);
    }
  })();
}

module.exports = app;
