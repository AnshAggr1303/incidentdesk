import request from 'supertest';
import { buildApp } from '../src/app.js';
import { Incident } from '../src/models/Incident.js';

const app = buildApp({ clientOrigin: 'http://localhost:5173' });
const alert = { service: 'payments', title: 'High latency', severity: 'high' };

// Make sure the partial unique index exists before the race test relies on it.
beforeAll(() => Incident.init());

describe('alert grouping', () => {
  it('groups an identical second alert into the open incident', async () => {
    const first = await request(app).post('/api/alerts').send(alert);
    const second = await request(app).post('/api/alerts').send(alert);
    expect(second.status).toBe(200);
    expect(second.body.created).toBe(false);
    expect(second.body.incident._id).toBe(first.body.incident._id);
    expect(second.body.incident.alertCount).toBe(2);
    expect(await Incident.countDocuments()).toBe(1);
  });

  it('does not add timeline entries for repeat alerts', async () => {
    await request(app).post('/api/alerts').send(alert);
    const second = await request(app).post('/api/alerts').send(alert);
    expect(second.body.incident.timeline).toHaveLength(1);
  });

  it('groups despite different casing and whitespace', async () => {
    await request(app).post('/api/alerts').send(alert);
    const res = await request(app)
      .post('/api/alerts')
      .send({ ...alert, service: ' PAYMENTS ', title: 'high LATENCY' });
    expect(res.status).toBe(200);
    expect(res.body.incident.alertCount).toBe(2);
  });

  it('creates a new incident for a different title', async () => {
    await request(app).post('/api/alerts').send(alert);
    const res = await request(app)
      .post('/api/alerts')
      .send({ ...alert, title: 'Errors' });
    expect(res.status).toBe(201);
    expect(await Incident.countDocuments()).toBe(2);
  });

  it('creates a new incident when the existing one is closed', async () => {
    const first = await request(app).post('/api/alerts').send(alert);
    await Incident.updateOne(
      { _id: first.body.incident._id },
      { isOpen: false, status: 'resolved' },
    );
    const res = await request(app).post('/api/alerts').send(alert);
    expect(res.status).toBe(201);
    expect(res.body.incident._id).not.toBe(first.body.incident._id);
  });

  it('ends with one open incident when identical alerts race', async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, () => request(app).post('/api/alerts').send(alert)),
    );
    expect(results.every((r) => r.status === 200 || r.status === 201)).toBe(true);
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    const open = await Incident.find({ isOpen: true });
    expect(open).toHaveLength(1);
    expect(open[0].alertCount).toBe(5);
  });
});
