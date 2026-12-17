import request from 'supertest';
import { buildApp } from '../src/app.js';

const app = buildApp({ clientOrigin: 'http://localhost:5173' });

describe('GET /api/health', () => {
  it('returns 200 { status: "ok" }', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
