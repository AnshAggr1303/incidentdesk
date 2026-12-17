import { Incident } from '../models/Incident.js';
import { Rotation } from '../models/Rotation.js';
import { getOnCallMember } from './oncall.service.js';

export function buildDedupKey(service, title) {
  return `${service.trim()}::${title.trim()}`.toLowerCase();
}

// Atomic: the filter and the increment happen in one step, so no alert is lost.
async function groupIntoOpenIncident(dedupKey, now) {
  return Incident.findOneAndUpdate(
    { dedupKey, isOpen: true },
    { $inc: { alertCount: 1 }, $set: { lastSeenAt: now } },
    { new: true },
  ).lean();
}

async function createIncident(alert, dedupKey, now) {
  const rotation = await Rotation.findOne().lean();
  const onCall = rotation ? getOnCallMember(rotation, now) : null;

  const timeline = [{ type: 'created', at: now }];
  if (onCall) timeline.push({ type: 'assigned', at: now, to: onCall });

  const incident = await Incident.create({
    ...alert,
    dedupKey,
    lastSeenAt: now,
    assignee: onCall,
    assignedAt: onCall ? now : null,
    timeline,
  });
  return incident.toObject();
}

export async function ingestAlert(alert, now = new Date()) {
  const dedupKey = buildDedupKey(alert.service, alert.title);

  const grouped = await groupIntoOpenIncident(dedupKey, now);
  if (grouped) return { incident: grouped, created: false };

  try {
    return { incident: await createIncident(alert, dedupKey, now), created: true };
  } catch (err) {
    if (err.code !== 11000) throw err;
    // Another request created the open incident between our update and create: group into it.
    const raced = await groupIntoOpenIncident(dedupKey, now);
    if (!raced) throw err;
    return { incident: raced, created: false };
  }
}
