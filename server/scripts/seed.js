import { config } from '../src/config/env.js';
import { connectDb, disconnectDb } from '../src/db.js';
import { User } from '../src/models/User.js';
import { putRotation } from '../src/services/rotation.service.js';

const demoUsers = [
  { name: 'Asha Rao', email: 'asha@example.com' },
  { name: 'Ben Carter', email: 'ben@example.com' },
  { name: 'Chen Wei', email: 'chen@example.com' },
  { name: 'Dana Okafor', email: 'dana@example.com' },
];

await connectDb(config.MONGODB_URI);

const members = [];
for (const u of demoUsers) {
  // Upsert so running the seed twice doesn't fail on the unique email.
  const user = await User.findOneAndUpdate({ email: u.email }, u, { upsert: true, new: true });
  members.push(String(user._id));
}

await putRotation({
  members,
  shiftHours: 8,
  startsAt: new Date(Date.now() - 60 * 60 * 1000),
  escalationMinutes: 15,
});

process.stdout.write(`Seeded ${members.length} users and a rotation\n`);
await disconnectDb();
