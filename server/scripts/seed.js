import { config } from '../src/config/env.js';
import { connectDb, disconnectDb } from '../src/db.js';
import { User } from '../src/models/User.js';
import { hashPassword } from '../src/services/password.service.js';
import { putRotation } from '../src/services/rotation.service.js';

const demoUsers = [
  { name: 'Asha Rao', email: 'asha@example.com' },
  { name: 'Ben Carter', email: 'ben@example.com' },
  { name: 'Chen Wei', email: 'chen@example.com' },
  { name: 'Dana Okafor', email: 'dana@example.com' },
];

const DEMO_PASSWORD = 'incidentdesk-demo';

await connectDb(config.MONGODB_URI);

const members = [];
for (const u of demoUsers) {
  // Upsert so running the seed twice doesn't fail on the unique email.
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const user = await User.findOneAndUpdate(
    { email: u.email },
    { ...u, passwordHash },
    { upsert: true, new: true },
  );
  members.push(String(user._id));
}

await putRotation({
  members,
  shiftHours: 8,
  startsAt: new Date(Date.now() - 60 * 60 * 1000),
  escalationMinutes: 15,
});

process.stdout.write(`Seeded ${members.length} users and a rotation\n`);
process.stdout.write(`Every demo user logs in with the password "${DEMO_PASSWORD}"\n`);
await disconnectDb();
