const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');

/**
 * Connects to MongoDB.
 * - Uses MONGODB_URI when provided.
 * - Falls back to an embedded MongoDB (mongodb-memory-server) for local
 *   development when MongoDB is not installed on the machine. Data is
 *   persisted under server/.mongo-data so restarts keep the demo data.
 */
async function connectDB() {
  mongoose.set('strictQuery', true);

  let uri = process.env.MONGODB_URI;

  if (!uri) {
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

  await mongoose.connect(uri, { dbName: 'ecocollect' });
  console.log(`✅ MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

module.exports = { connectDB };
