import request from 'supertest';
import { buildApp } from '../src/app.js';

const app = buildApp({ clientOrigin: 'http://localhost:5173' });

describe('users', () => {
  it('POST /api/users creates a user with a lowercased email', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Asha', email: 'ASHA@Example.com' });
    expect(res.status).toBe(201);
    expect(res.body.email).toBe('asha@example.com');
  });

  it('rejects an invalid email with 400', async () => {
    const res = await request(app).post('/api/users').send({ name: 'Asha', email: 'nope' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/users').send({ name: 'Asha', email: 'a@x.com' });
    const res = await request(app).post('/api/users').send({ name: 'Other', email: 'A@x.com' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('GET /api/users returns a paginated list', async () => {
    await request(app).post('/api/users').send({ name: 'Asha', email: 'a@x.com' });
    await request(app).post('/api/users').send({ name: 'Ben', email: 'b@x.com' });
    const res = await request(app).get('/api/users?page=1&limit=1');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, limit: 1, total: 2 });
    expect(res.body.data).toHaveLength(1);
  });

  it('rejects limit above 100 with 400', async () => {
    const res = await request(app).get('/api/users?limit=101');
    expect(res.status).toBe(400);
  });
});
