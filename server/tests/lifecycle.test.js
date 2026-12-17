import request from 'supertest';
import { buildApp } from '../src/app.js';
import { Incident } from '../src/models/Incident.js';
import { TRANSITIONS } from '../src/services/lifecycle.service.js';
import { loginNewUser } from './helpers.js';

const app = buildApp({ clientOrigin: 'http://localhost:5173' });
const alert = { service: 'api', title: 'Down', severity: 'critical' };
const unknownId = '507f1f77bcf86cd799439011';
let api;
let actor;

beforeEach(async () => {
  ({ api, user: actor } = await loginNewUser(app, { name: 'Asha', email: 'a@x.com' }));
});

async function triggerIncident() {
  const created = await api.post('/api/alerts').send(alert);
  return created.body.incident._id;
}

describe('transition rules', () => {
  it('only allows triggered → acknowledged → resolved', () => {
    expect(TRANSITIONS.acknowledge).toMatchObject({ from: 'triggered', to: 'acknowledged' });
    expect(TRANSITIONS.resolve).toMatchObject({ from: 'acknowledged', to: 'resolved' });
    expect(Object.keys(TRANSITIONS)).toEqual(['acknowledge', 'resolve']);
  });
});

describe('lifecycle endpoints', () => {
  it('goes triggered → acknowledged → resolved, recording the logged-in user', async () => {
    const id = await triggerIncident();
    const ack = await api.post(`/api/incidents/${id}/acknowledge`);
    expect(ack.status).toBe(200);
    expect(ack.body).toMatchObject({ status: 'acknowledged', isOpen: true });
    expect(ack.body.acknowledgedAt).toBeTruthy();

    const res = await api.post(`/api/incidents/${id}/resolve`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'resolved', isOpen: false });
    expect(res.body.resolvedAt).toBeTruthy();
    expect(res.body.timeline.map((e) => e.type)).toEqual(['created', 'acknowledged', 'resolved']);
    expect(res.body.timeline[1].actor).toBe(String(actor._id));
    expect(res.body.timeline[2].actor).toBe(String(actor._id));
  });

  it('ignores an actorId sent in the body: the actor comes from the token', async () => {
    const id = await triggerIncident();
    const res = await api.post(`/api/incidents/${id}/acknowledge`).send({ actorId: unknownId });
    expect(res.status).toBe(200);
    expect(res.body.timeline[1].actor).toBe(String(actor._id));
  });

  it('rejects resolving a triggered incident with 409', async () => {
    const id = await triggerIncident();
    const res = await api.post(`/api/incidents/${id}/resolve`);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INVALID_TRANSITION');
    expect(res.body.error.message).toBe('Cannot resolve an incident that is triggered');
  });

  it('rejects a double acknowledge with 409', async () => {
    const id = await triggerIncident();
    await api.post(`/api/incidents/${id}/acknowledge`);
    const res = await api.post(`/api/incidents/${id}/acknowledge`);
    expect(res.status).toBe(409);
  });

  it('applies a transition once when requests race', async () => {
    const id = await triggerIncident();
    const results = await Promise.all(
      [1, 2, 3].map(() => api.post(`/api/incidents/${id}/acknowledge`)),
    );
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    const incident = await Incident.findById(id);
    expect(incident.timeline.filter((e) => e.type === 'acknowledged')).toHaveLength(1);
  });

  it('returns 404 for an unknown incident', async () => {
    const res = await api.post(`/api/incidents/${unknownId}/acknowledge`);
    expect(res.status).toBe(404);
  });

  it('requires a token', async () => {
    const id = await triggerIncident();
    const res = await request(app).post(`/api/incidents/${id}/acknowledge`);
    expect(res.status).toBe(401);
  });

  it('lets a later identical alert create a new incident after resolve', async () => {
    const id = await triggerIncident();
    await api.post(`/api/incidents/${id}/acknowledge`);
    await api.post(`/api/incidents/${id}/resolve`);
    const res = await api.post('/api/alerts').send(alert);
    expect(res.status).toBe(201);
    expect(res.body.incident._id).not.toBe(id);
  });
});

describe('POST /api/incidents/:id/notes', () => {
  it('adds a note_added timeline entry by the logged-in user (201)', async () => {
    const id = await triggerIncident();
    const res = await api.post(`/api/incidents/${id}/notes`).send({ text: 'Looking' });
    expect(res.status).toBe(201);
    const last = res.body.timeline.at(-1);
    expect(last).toMatchObject({ type: 'note_added', text: 'Looking', actor: String(actor._id) });
  });

  it('works on a resolved incident', async () => {
    const id = await triggerIncident();
    await api.post(`/api/incidents/${id}/acknowledge`);
    await api.post(`/api/incidents/${id}/resolve`);
    const res = await api.post(`/api/incidents/${id}/notes`).send({ text: 'RCA' });
    expect(res.status).toBe(201);
  });

  it('rejects an empty note with 400', async () => {
    const id = await triggerIncident();
    const res = await api.post(`/api/incidents/${id}/notes`).send({ text: '  ' });
    expect(res.status).toBe(400);
  });

  it('returns 404 for an unknown incident', async () => {
    const res = await api.post(`/api/incidents/${unknownId}/notes`).send({ text: 'x' });
    expect(res.status).toBe(404);
  });
});
