import jwt from 'jsonwebtoken';
import request from 'supertest';
import { buildApp } from '../src/app.js';
import { Incident } from '../src/models/Incident.js';
import { User } from '../src/models/User.js';
import { loginNewUser, TEST_PASSWORD } from './helpers.js';

const app = buildApp({ clientOrigin: 'http://localhost:5173' });
const alert = { service: 'api', title: 'Down', severity: 'high' };
const secret = process.env.JWT_SECRET;

describe('POST /api/auth/login', () => {
  it('returns a token and the user, never the password hash', async () => {
    await loginNewUser(app, { email: 'asha@example.com', name: 'Asha' });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ASHA@example.com', password: TEST_PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com' });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('issues a token that expires in 8 hours with the user id as sub', async () => {
    const { user, token } = await loginNewUser(app);
    const payload = jwt.decode(token);
    expect(payload.sub).toBe(String(user._id));
    expect(payload.exp - payload.iat).toBe(8 * 60 * 60);
  });

  it('gives the same 401 for a wrong password and an unknown email', async () => {
    await loginNewUser(app, { email: 'asha@example.com' });
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'wrong-password' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: TEST_PASSWORD });
    for (const res of [wrongPassword, unknownEmail]) {
      expect(res.status).toBe(401);
      expect(res.body.error).toEqual({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
        details: null,
      });
    }
  });

  it('rejects a missing password with 400', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a@x.com' });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the current user without the hash', async () => {
    const { api, user } = await loginNewUser(app);
    const res = await api.get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ _id: String(user._id), name: user.name, email: user.email });
  });
});

describe('requireAuth', () => {
  it('returns 401 UNAUTHORIZED without a token', async () => {
    const res = await request(app).get('/api/incidents');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('keeps /api/health public', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
  });

  it('returns 401 for a garbage token', async () => {
    const res = await request(app).get('/api/incidents').set('Authorization', 'Bearer not-a-jwt');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 401 for a token signed with another secret', async () => {
    const { user } = await loginNewUser(app);
    const forged = jwt.sign({ sub: String(user._id) }, 'some-other-secret-of-sufficient-length!!');
    const res = await request(app).get('/api/incidents').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });

  it('returns 401 for an expired token', async () => {
    const { user } = await loginNewUser(app);
    const expired = jwt.sign({ sub: String(user._id) }, secret, { expiresIn: -10 });
    const res = await request(app).get('/api/incidents').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
  });

  it('returns 401 when the token belongs to a user that no longer exists', async () => {
    const { user, headers } = await loginNewUser(app);
    await User.deleteOne({ _id: user._id });
    const res = await request(app).get('/api/incidents').set(headers);
    expect(res.status).toBe(401);
  });

  it('protects the other routes too', async () => {
    for (const [method, url] of [
      ['get', '/api/users'],
      ['post', '/api/users'],
      ['get', '/api/rotation'],
      ['put', '/api/rotation'],
      ['get', '/api/dashboard'],
    ]) {
      const res = await request(app)[method](url);
      expect(res.status).toBe(401);
    }
  });
});

describe('POST /api/alerts authentication', () => {
  it('accepts a valid X-API-Key', async () => {
    const res = await request(app)
      .post('/api/alerts')
      .set('X-API-Key', process.env.ALERTS_API_KEY)
      .send(alert);
    expect(res.status).toBe(201);
  });

  it('rejects a wrong X-API-Key with 401', async () => {
    const res = await request(app).post('/api/alerts').set('X-API-Key', 'wrong-key').send(alert);
    expect(res.status).toBe(401);
    expect(await Incident.countDocuments()).toBe(0);
  });

  it('rejects an alert with neither a token nor a key', async () => {
    const res = await request(app).post('/api/alerts').send(alert);
    expect(res.status).toBe(401);
  });

  it('accepts a valid Bearer token', async () => {
    const { api } = await loginNewUser(app);
    const res = await api.post('/api/alerts').send(alert);
    expect(res.status).toBe(201);
  });
});
