import { buildApp } from '../src/app.js';
import { loginNewUser } from './helpers.js';

const app = buildApp({ clientOrigin: 'http://localhost:5173' });
const password = 'password123';
let api;

beforeEach(async () => {
  ({ api } = await loginNewUser(app));
});

describe('users', () => {
  it('POST /api/users creates a user with a lowercased email and no hash', async () => {
    const res = await api
      .post('/api/users')
      .send({ name: 'Asha', email: 'ASHA@Example.com', password });
    expect(res.status).toBe(201);
    expect(res.body.email).toBe('asha@example.com');
    expect(res.body).not.toHaveProperty('passwordHash');
    expect(res.body).not.toHaveProperty('password');
  });

  it('rejects an invalid email with 400', async () => {
    const res = await api.post('/api/users').send({ name: 'Asha', email: 'nope', password });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a missing or short password with 400', async () => {
    const missing = await api.post('/api/users').send({ name: 'Asha', email: 'a@x.com' });
    const short = await api
      .post('/api/users')
      .send({ name: 'Asha', email: 'a@x.com', password: 'short' });
    expect(missing.status).toBe(400);
    expect(short.status).toBe(400);
    expect(short.body.error.details[0].field).toBe('password');
  });

  it('rejects a duplicate email with 409', async () => {
    await api.post('/api/users').send({ name: 'Asha', email: 'a@x.com', password });
    const res = await api.post('/api/users').send({ name: 'Other', email: 'A@x.com', password });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('GET /api/users returns a paginated list without password hashes', async () => {
    await api.post('/api/users').send({ name: 'Asha', email: 'a@x.com', password });
    await api.post('/api/users').send({ name: 'Ben', email: 'b@x.com', password });
    const res = await api.get('/api/users?page=1&limit=2');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, limit: 2, total: 3 }); // two created + the test login
    expect(res.body.data).toHaveLength(2);
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('rejects limit above 100 with 400', async () => {
    const res = await api.get('/api/users?limit=101');
    expect(res.status).toBe(400);
  });
});
