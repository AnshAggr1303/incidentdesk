import { Incident } from '../models/Incident.js';
import { Rotation } from '../models/Rotation.js';
import { getOnCallMember } from './oncall.service.js';

export function buildDedupKey(service, title) {
  return `${service.trim()}::${title.trim()}`.toLowerCase();
}

export async function ingestAlert(alert, now = new Date()) {
  const rotation = await Rotation.findOne().lean();
  const onCall = rotation ? getOnCallMember(rotation, now) : null;

  const timeline = [{ type: 'created', at: now }];
  if (onCall) timeline.push({ type: 'assigned', at: now, to: onCall });

  const incident = await Incident.create({
    ...alert,
    dedupKey: buildDedupKey(alert.service, alert.title),
    lastSeenAt: now,
    assignee: onCall,
    assignedAt: onCall ? now : null,
    timeline,
  });
  return { incident: incident.toObject(), created: true };
}
