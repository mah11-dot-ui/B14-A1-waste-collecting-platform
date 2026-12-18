/**
 * One-off helper: warms up the embedded MongoDB binary so the first
 * server/seed start is fast. Safe to run multiple times.
 */
const path = require('path');
const fs = require('fs');

(async () => {
  const { MongoMemoryServer } = require('mongodb-memory-server');
  const dbPath = path.join(__dirname, '..', '.mongo-data');
  fs.mkdirSync(dbPath, { recursive: true });
  const server = await MongoMemoryServer.create({
    instance: { dbPath, storageEngine: 'wiredTiger', launchTimeout: 120000 },
  });
  console.log('MONGO READY:', server.getUri());
  await server.stop();
})().catch((err) => {
  console.error('FAILED:', err);
  process.exit(1);
});
