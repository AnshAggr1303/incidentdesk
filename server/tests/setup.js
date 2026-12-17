// Set before any test imports config/env.js, which validates these and exits if they are missing.
process.env.MONGODB_URI ??= 'mongodb://unused-in-tests';
process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';
process.env.ALERTS_API_KEY = 'test-alerts-api-key';

import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterEach(async () => {
  const { collections } = mongoose.connection;
  for (const name of Object.keys(collections)) {
    await collections[name].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});
