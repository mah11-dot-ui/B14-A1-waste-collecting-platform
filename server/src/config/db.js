const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');

let connectPromise = null;

/**
 * Connects to MongoDB.
 * - Uses MONGODB_URI when provided.
 * - Falls back to an embedded MongoDB (mongodb-memory-server) for local
 *   development when MongoDB is not installed on the machine. Data is
 *   persisted under server/.mongo-data so restarts keep the demo data.
 * - Never starts the embedded database on serverless hosts (e.g. Vercel):
 *   their filesystem is read-only and the process is short-lived.
 */
async function connectOnce() {
  mongoose.set('strictQuery', true);

  let uri = process.env.MONGODB_URI;

  if (!uri) {
    if (process.env.VERCEL) {
      throw new Error('MONGODB_URI is not configured. Add it in the Vercel project environment variables.');
    }
    // Lazy require: the package is only a devDependency.
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const dbPath = path.join(__dirname, '..', '..', '.mongo-data');
    fs.mkdirSync(dbPath, { recursive: true });
    const memoryServer = await MongoMemoryServer.create({
      instance: { dbPath, storageEngine: 'wiredTiger', launchTimeout: 120000 },
    });
    uri = memoryServer.getUri('ecocollect');
    global.__MEMORY_MONGO__ = memoryServer;
    console.log('🧪 Using embedded MongoDB (no MONGODB_URI configured)');
  }

  await mongoose.connect(uri, {
    dbName: 'ecocollect',
    serverSelectionTimeoutMS: 8000,
    connectTimeoutMS: 8000,
  });
  console.log(`✅ MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

/**
 * Returns a cached connection. Serverless functions are reused between
 * invocations, so we connect once per process instead of per request.
 */
async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!connectPromise) {
    connectPromise = connectOnce().catch((err) => {
      connectPromise = null;
      throw err;
    });
  }
  return connectPromise;
}

module.exports = { connectDB };
