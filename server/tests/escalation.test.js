import { buildApp } from '../src/app.js';
import { loginNewUser } from './helpers.js';
import { Incident } from '../src/models/Incident.js';
import { ingestAlert } from '../src/services/alert.service.js';
import { escalateOverdue } from '../src/services/escalation.service.js';

const app = buildApp({ clientOrigin: 'http://localhost:5173' });
let api;

beforeEach(async () => {
  ({ api } = await loginNewUser(app));
});
const startsAt = new Date('2026-01-01T00:00:00Z');
const minutesAfter = (m) => new Date(startsAt.getTime() + m * 60000);

async function makeUsers(names) {
  const users = [];
  for (const name of names) {
    const res = await api
      .post('/api/users')
      .send({ name, email: `${name}@x.com`, password: 'password123' });
    users.push(res.body);
  }
  return users;
}

// 24h shifts, 15 min escalation: first member is on call for the first day.
async function setRotation(users) {
  await api.put('/api/rotation').send({
    members: users.map((u) => u._id),
    shiftHours: 24,
    startsAt,
    escalationMinutes: 15,
  });
}

async function triggerAlert(now) {
  const { incident } = await ingestAlert({ service: 'api', title: 'Down', severity: 'high' }, now);
  return incident._id;
}

describe('escalateOverdue', () => {
  it('leaves an incident that is not overdue yet', async () => {
    const users = await makeUsers(['a', 'b']);
    await setRotation(users);
    const id = await triggerAlert(minutesAfter(0));
    expect(await escalateOverdue(minutesAfter(14))).toBe(0);
    const incident = await Incident.findById(id);
    expect(incident.escalationLevel).toBe(0);
    expect(String(incident.assignee)).toBe(users[0]._id);
  });

  it('reassigns an overdue incident to the next member and logs it', async () => {
    const users = await makeUsers(['a', 'b']);
    await setRotation(users);
    const id = await triggerAlert(minutesAfter(0));
    expect(await escalateOverdue(minutesAfter(15))).toBe(1);
    const incident = await Incident.findById(id);
    expect(String(incident.assignee)).toBe(users[1]._id);
    expect(incident.assignedAt).toEqual(minutesAfter(15));
    expect(incident.escalationLevel).toBe(1);
    const last = incident.timeline.at(-1);
    expect(last.type).toBe('escalated');
    expect(String(last.to)).toBe(users[1]._id);
    expect(last.actor).toBeNull();
  });

  it('does not escalate the same step twice in one window', async () => {
    const users = await makeUsers(['a', 'b']);
    await setRotation(users);
    await triggerAlert(minutesAfter(0));
    await escalateOverdue(minutesAfter(15));
    expect(await escalateOverdue(minutesAfter(16))).toBe(0);
  });

  it('leaves an incident acknowledged in the meantime', async () => {
    const users = await makeUsers(['a', 'b']);
    await setRotation(users);
    const id = await triggerAlert(minutesAfter(0));
    await Incident.updateOne({ _id: id }, { status: 'acknowledged' });
    expect(await escalateOverdue(minutesAfter(60))).toBe(0);
    expect((await Incident.findById(id)).escalationLevel).toBe(0);
  });

  it('keeps a single-member rotation on the same person but bumps the level', async () => {
    const users = await makeUsers(['a']);
    await setRotation(users);
    const id = await triggerAlert(minutesAfter(0));
    await escalateOverdue(minutesAfter(15));
    const incident = await Incident.findById(id);
    expect(String(incident.assignee)).toBe(users[0]._id);
    expect(incident.escalationLevel).toBe(1);
  });

  it('wraps around from the last member to the first', async () => {
    const users = await makeUsers(['a', 'b']);
    await setRotation(users);
    const id = await triggerAlert(minutesAfter(0));
    await escalateOverdue(minutesAfter(15));
    await escalateOverdue(minutesAfter(30));
    const incident = await Incident.findById(id);
    expect(String(incident.assignee)).toBe(users[0]._id);
    expect(incident.escalationLevel).toBe(2);
  });

  it('assigns a triggered incident that had no assignee to the current on-call', async () => {
    const id = await triggerAlert(minutesAfter(0)); // no rotation yet
    const users = await makeUsers(['a', 'b']);
    await setRotation(users);
    await escalateOverdue(minutesAfter(1));
    const incident = await Incident.findById(id);
    expect(String(incident.assignee)).toBe(users[0]._id);
    expect(incident.timeline.at(-1).type).toBe('assigned');
  });

  it('does nothing without a rotation', async () => {
    await triggerAlert(minutesAfter(0));
    expect(await escalateOverdue(minutesAfter(60))).toBe(0);
  });
});
