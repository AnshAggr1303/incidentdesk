import { buildApp } from '../src/app.js';
import { loginNewUser } from './helpers.js';
import { Incident } from '../src/models/Incident.js';

const app = buildApp({ clientOrigin: 'http://localhost:5173' });
let api;

beforeEach(async () => {
  ({ api } = await loginNewUser(app));
});

async function seedIncident(overrides, createdAt) {
  const base = {
    service: 'api',
    title: 'T',
    severity: 'low',
    status: 'triggered',
    isOpen: true,
    lastSeenAt: new Date(),
    timeline: [{ type: 'created', at: new Date() }],
  };
  const doc = { ...base, ...overrides };
  doc.dedupKey = `${doc.service}::${doc.title}`.toLowerCase();
  return Incident.create({ ...doc, createdAt });
}

async function seedMany() {
  await seedIncident({ service: 'api', title: 'A', severity: 'high' }, new Date('2026-01-01'));
  await seedIncident(
    { service: 'db', title: 'B', severity: 'high', status: 'acknowledged' },
    new Date('2026-01-02'),
  );
  await seedIncident(
    { service: 'api', title: 'C', severity: 'low', status: 'resolved', isOpen: false },
    new Date('2026-01-03'),
  );
}

describe('GET /api/incidents', () => {
  it('lists newest first without the timeline', async () => {
    await seedMany();
    const res = await api.get('/api/incidents');
    expect(res.status).toBe(200);
    expect(res.body.data.map((i) => i.title)).toEqual(['C', 'B', 'A']);
    expect(res.body.data[0]).not.toHaveProperty('timeline');
    expect(res.body).toMatchObject({ page: 1, limit: 20, total: 3 });
  });

  it('filters by status', async () => {
    await seedMany();
    const res = await api.get('/api/incidents?status=acknowledged');
    expect(res.body.data.map((i) => i.title)).toEqual(['B']);
  });

  it('filters by severity', async () => {
    await seedMany();
    const res = await api.get('/api/incidents?severity=high');
    expect(res.body.total).toBe(2);
  });

  it('filters by service', async () => {
    await seedMany();
    const res = await api.get('/api/incidents?service=db');
    expect(res.body.data.map((i) => i.title)).toEqual(['B']);
  });

  it('combines filters', async () => {
    await seedMany();
    const res = await api.get('/api/incidents?service=api&severity=high');
    expect(res.body.data.map((i) => i.title)).toEqual(['A']);
  });

  it('paginates', async () => {
    await seedMany();
    const res = await api.get('/api/incidents?page=2&limit=2');
    expect(res.body).toMatchObject({ page: 2, limit: 2, total: 3 });
    expect(res.body.data.map((i) => i.title)).toEqual(['A']);
  });

  it('rejects limit above 100 with 400', async () => {
    const res = await api.get('/api/incidents?limit=101');
    expect(res.status).toBe(400);
  });

  it('rejects an invalid status with 400', async () => {
    const res = await api.get('/api/incidents?status=bogus');
    expect(res.status).toBe(400);
  });
});

describe('GET /api/incidents/:id', () => {
  it('returns the incident with populated assignee and timeline users', async () => {
    const user = await api
      .post('/api/users')
      .send({ name: 'Asha', email: 'a@x.com', password: 'password123' });
    await api
      .put('/api/rotation')
      .send({ members: [user.body._id], shiftHours: 8, startsAt: '2020-01-01T00:00:00Z' });
    const created = await api
      .post('/api/alerts')
      .send({ service: 'api', title: 'Down', severity: 'critical' });
    const res = await api.get(`/api/incidents/${created.body.incident._id}`);
    expect(res.status).toBe(200);
    expect(res.body.assignee).toMatchObject({
      name: 'Asha',
      email: 'a@x.com',
    });
    expect(res.body.timeline[1].to).toMatchObject({ name: 'Asha' });
  });

  it('returns 400 for an invalid id', async () => {
    const res = await api.get('/api/incidents/abc');
    expect(res.status).toBe(400);
  });

  it('returns 404 for an unknown id', async () => {
    const res = await api.get('/api/incidents/507f1f77bcf86cd799439011');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
