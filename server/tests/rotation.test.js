import { buildApp } from '../src/app.js';
import { loginNewUser } from './helpers.js';

const app = buildApp({ clientOrigin: 'http://localhost:5173' });
let api;

beforeEach(async () => {
  ({ api } = await loginNewUser(app));
});

async function makeUsers() {
  const ids = [];
  for (const name of ['Asha', 'Ben']) {
    const res = await api
      .post('/api/users')
      .send({ name, email: `${name}@x.com`, password: 'password123' });
    ids.push(res.body._id);
  }
  return ids;
}

describe('rotation', () => {
  it('GET /api/rotation is 404 before one exists', async () => {
    const res = await api.get('/api/rotation');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('PUT creates the rotation and returns populated members and onCallNow', async () => {
    const [asha, ben] = await makeUsers();
    const res = await api
      .put('/api/rotation')
      .send({ members: [asha, ben], shiftHours: 8, startsAt: '2020-01-01T00:00:00Z' });
    expect(res.status).toBe(200);
    expect(res.body.members.map((m) => m.name)).toEqual(['Asha', 'Ben']);
    expect(res.body.escalationMinutes).toBe(15);
    expect(['Asha', 'Ben']).toContain(res.body.onCallNow.name);
  });

  it('PUT twice keeps a single rotation document', async () => {
    const [asha, ben] = await makeUsers();
    const body = { members: [asha], shiftHours: 8, startsAt: '2020-01-01T00:00:00Z' };
    await api.put('/api/rotation').send(body);
    await api.put('/api/rotation').send({ ...body, members: [ben] });
    const res = await api.get('/api/rotation');
    expect(res.body.members.map((m) => m.name)).toEqual(['Ben']);
  });

  it('GET has onCallNow null when the rotation has not started', async () => {
    const [asha] = await makeUsers();
    await api
      .put('/api/rotation')
      .send({ members: [asha], shiftHours: 8, startsAt: '2999-01-01T00:00:00Z' });
    const res = await api.get('/api/rotation');
    expect(res.body.onCallNow).toBeNull();
  });

  it('PUT rejects an unknown member id with 400', async () => {
    const res = await api
      .put('/api/rotation')
      .send({ members: ['507f1f77bcf86cd799439011'], shiftHours: 8, startsAt: '2020-01-01' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('PUT rejects a malformed member id with 400', async () => {
    const res = await api
      .put('/api/rotation')
      .send({ members: ['abc'], shiftHours: 8, startsAt: '2020-01-01' });
    expect(res.status).toBe(400);
  });
});
