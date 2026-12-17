import { Incident } from '../models/Incident.js';
import { Rotation } from '../models/Rotation.js';
import { getNextMember, getOnCallMember } from './oncall.service.js';

const MINUTE_MS = 60 * 1000;

async function escalateOne(incident, rotation, now) {
  const next = getNextMember(rotation, incident.assignee);
  // Matching the old assignedAt means a second worker run can't escalate the same step twice.
  const result = await Incident.updateOne(
    { _id: incident._id, status: 'triggered', assignedAt: incident.assignedAt },
    {
      $set: { assignee: next, assignedAt: now },
      $inc: { escalationLevel: 1 },
      $push: { timeline: { type: 'escalated', at: now, to: next } },
    },
  );
  return result.modifiedCount;
}

async function assignUnassigned(rotation, now) {
  const onCall = getOnCallMember(rotation, now);
  if (!onCall) return;
  await Incident.updateMany(
    { status: 'triggered', assignee: null },
    {
      $set: { assignee: onCall, assignedAt: now },
      $push: { timeline: { type: 'assigned', at: now, to: onCall } },
    },
  );
}

// Returns how many incidents were escalated.
export async function escalateOverdue(now = new Date()) {
  const rotation = await Rotation.findOne().lean();
  if (!rotation || rotation.members.length === 0) return 0;

  await assignUnassigned(rotation, now);

  const cutoff = new Date(now.getTime() - rotation.escalationMinutes * MINUTE_MS);
  const overdue = await Incident.find({ status: 'triggered', assignedAt: { $lte: cutoff } }).lean();

  let escalated = 0;
  for (const incident of overdue) {
    escalated += await escalateOne(incident, rotation, now);
  }
  return escalated;
}
