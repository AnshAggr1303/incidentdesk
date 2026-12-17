import request from 'supertest';
import { User } from '../src/models/User.js';
import { hashPassword } from '../src/services/password.service.js';

export const TEST_PASSWORD = 'correct-horse-battery';

// Creates a user straight in the database (the users API itself needs a login) and logs in.
export async function loginNewUser(app, { name = 'Tester', email = 'tester@example.com' } = {}) {
  const user = await User.create({
    name,
    email,
    passwordHash: await hashPassword(TEST_PASSWORD),
  });
  const res = await request(app).post('/api/auth/login').send({ email, password: TEST_PASSWORD });
  const headers = { Authorization: `Bearer ${res.body.token}` };
  return { user: user.toObject(), token: res.body.token, headers, api: authedClient(app, headers) };
}

// Same as supertest's request(app), but every call carries the given headers.
export function authedClient(app, headers) {
  const call = (method) => (url) => request(app)[method](url).set(headers);
  return { get: call('get'), post: call('post'), put: call('put') };
}
