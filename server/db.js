import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer = null;

export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const externalUri = process.env.MONGODB_URI?.trim();
  if (externalUri) {
    await mongoose.connect(externalUri);
    console.log('Connected to external MongoDB instance');
    return;
  }

  const dbPath = path.resolve(process.cwd(), 'data', 'mongodb');
  fs.mkdirSync(dbPath, { recursive: true });

  mongoServer = await MongoMemoryServer.create({
    instance: {
      dbPath,
      storageEngine: 'wiredTiger',
      dbName: 'stdrepo',
    },
  });

  const uri = mongoServer.getUri('stdrepo');
  await mongoose.connect(uri);
  console.log('Connected to local MongoDB instance');
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
  }
}
