import { buildApp } from '../src/app.js';
import { loginNewUser } from './helpers.js';
import { buildDedupKey } from '../src/services/alert.service.js';

const app = buildApp({ clientOrigin: 'http://localhost:5173' });
let api;

beforeEach(async () => {
  ({ api } = await loginNewUser(app));
});
const alert = { service: 'payments', title: 'High latency', severity: 'high' };

async function setUpRotation() {
  const user = await api
    .post('/api/users')
    .send({ name: 'Asha', email: 'a@x.com', password: 'password123' });
  await api
    .put('/api/rotation')
    .send({ members: [user.body._id], shiftHours: 8, startsAt: '2020-01-01T00:00:00Z' });
  return user.body;
}

describe('buildDedupKey', () => {
  it('trims and lowercases service::title', () => {
    expect(buildDedupKey(' Payments ', ' High Latency ')).toBe('payments::high latency');
  });
});

describe('POST /api/alerts', () => {
  it('creates a triggered incident assigned to the on-call user', async () => {
    const user = await setUpRotation();
    const res = await api.post('/api/alerts').send(alert);
    expect(res.status).toBe(201);
    expect(res.body.created).toBe(true);
    const { incident } = res.body;
    expect(incident).toMatchObject({
      status: 'triggered',
      isOpen: true,
      alertCount: 1,
      assignee: user._id,
      dedupKey: 'payments::high latency',
    });
    expect(incident.timeline.map((e) => e.type)).toEqual(['created', 'assigned']);
    expect(incident.timeline[1].to).toBe(user._id);
  });

  it('creates an unassigned incident when there is no rotation', async () => {
    const res = await api.post('/api/alerts').send(alert);
    expect(res.status).toBe(201);
    expect(res.body.incident.assignee).toBeNull();
    expect(res.body.incident.timeline.map((e) => e.type)).toEqual(['created']);
  });

  it('rejects an invalid severity with 400', async () => {
    const res = await api.post('/api/alerts').send({ ...alert, severity: 'urgent' });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('severity');
  });

  it('rejects a missing title with 400', async () => {
    const res = await api.post('/api/alerts').send({ service: 'payments', severity: 'low' });
    expect(res.status).toBe(400);
  });
});
