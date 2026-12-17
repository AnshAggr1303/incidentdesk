import { buildApp } from '../src/app.js';
import { loginNewUser } from './helpers.js';
import { Incident } from '../src/models/Incident.js';
import { getDashboard } from '../src/services/dashboard.service.js';

const app = buildApp({ clientOrigin: 'http://localhost:5173' });
let api;

beforeEach(async () => {
  ({ api } = await loginNewUser(app));
});
const now = new Date('2026-03-10T12:00:00Z');
const at = (iso) => new Date(iso);

function make(fields) {
  const doc = {
    service: 'api',
    title: 'T',
    severity: 'low',
    status: 'triggered',
    isOpen: true,
    alertCount: 1,
    lastSeenAt: now,
    ...fields,
  };
  doc.dedupKey = `${doc.service}::${doc.title}::${Math.random()}`;
  return Incident.create(doc);
}

describe('getDashboard', () => {
  it('returns zeros and nulls when there is no data', async () => {
    expect(await getDashboard(7, now)).toEqual({
      openBySeverity: { critical: 0, high: 0, medium: 0, low: 0 },
      mttaMinutes: null,
      mttrMinutes: null,
      noisiestServices: [],
    });
  });

  it('counts open incidents by severity with zeros for missing ones', async () => {
    await make({ severity: 'critical', createdAt: at('2026-03-10T00:00:00Z') });
    await make({ severity: 'critical', createdAt: at('2026-03-09T00:00:00Z') });
    await make({ severity: 'low', createdAt: at('2026-03-09T00:00:00Z') });
    await make({
      severity: 'high',
      isOpen: false,
      status: 'resolved',
      createdAt: at('2026-03-09T00:00:00Z'),
    });
    const result = await getDashboard(7, now);
    expect(result.openBySeverity).toEqual({ critical: 2, high: 0, medium: 0, low: 1 });
  });

  it('computes MTTA and MTTR in minutes', async () => {
    const created = at('2026-03-10T10:00:00Z');
    await make({ createdAt: created, acknowledgedAt: at('2026-03-10T10:10:00Z') });
    await make({
      createdAt: created,
      acknowledgedAt: at('2026-03-10T10:20:00Z'),
      resolvedAt: at('2026-03-10T11:00:00Z'),
      status: 'resolved',
      isOpen: false,
    });
    await make({ createdAt: created }); // never acknowledged: ignored by both averages
    const result = await getDashboard(7, now);
    expect(result.mttaMinutes).toBe(15);
    expect(result.mttrMinutes).toBe(60);
  });

  it('ranks noisiest services by total alertCount, top 5', async () => {
    const createdAt = at('2026-03-10T00:00:00Z');
    await make({ service: 'db', alertCount: 10, createdAt });
    await make({ service: 'db', alertCount: 5, createdAt });
    await make({ service: 'api', alertCount: 20, createdAt });
    for (const s of ['a', 'b', 'c', 'd']) await make({ service: s, alertCount: 1, createdAt });
    const result = await getDashboard(7, now);
    expect(result.noisiestServices).toHaveLength(5);
    expect(result.noisiestServices[0]).toEqual({
      service: 'api',
      alertCount: 20,
      incidentCount: 1,
    });
    expect(result.noisiestServices[1]).toEqual({ service: 'db', alertCount: 15, incidentCount: 2 });
  });

  it('includes incidents exactly at the window boundary and excludes older ones', async () => {
    const boundary = at('2026-03-03T12:00:00Z'); // now - 7 days
    await make({
      service: 'edge',
      alertCount: 3,
      createdAt: boundary,
      acknowledgedAt: at('2026-03-03T12:30:00Z'),
    });
    await make({ service: 'old', alertCount: 9, createdAt: new Date(boundary.getTime() - 1) });
    const result = await getDashboard(7, now);
    expect(result.noisiestServices.map((s) => s.service)).toEqual(['edge']);
    expect(result.mttaMinutes).toBe(30);
  });
});

describe('GET /api/dashboard', () => {
  it('returns 200 with the default window', async () => {
    const res = await api.get('/api/dashboard');
    expect(res.status).toBe(200);
    expect(res.body.openBySeverity).toEqual({ critical: 0, high: 0, medium: 0, low: 0 });
  });

  it('rejects days outside 1–90 with 400', async () => {
    expect((await api.get('/api/dashboard?days=0')).status).toBe(400);
    expect((await api.get('/api/dashboard?days=91')).status).toBe(400);
  });
});
