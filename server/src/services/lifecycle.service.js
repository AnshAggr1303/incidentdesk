import { Incident } from '../models/Incident.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

// The only legal moves: triggered → acknowledged → resolved.
export const TRANSITIONS = {
  acknowledge: { from: 'triggered', to: 'acknowledged', timestamp: 'acknowledgedAt' },
  resolve: { from: 'acknowledged', to: 'resolved', timestamp: 'resolvedAt' },
};

async function assertActorExists(actorId) {
  if (!(await User.exists({ _id: actorId }))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Actor is not an existing user', [
      { in: 'body', field: 'actorId', message: 'Unknown user id' },
    ]);
  }
}

async function throwNotFoundOrInvalid(id, action) {
  const current = await Incident.findById(id).select('status').lean();
  if (!current) throw new AppError(404, 'NOT_FOUND', 'Incident not found');
  throw new AppError(
    409,
    'INVALID_TRANSITION',
    `Cannot ${action} an incident that is ${current.status}`,
  );
}

async function transition(action, id, actorId, now) {
  const rule = TRANSITIONS[action];
  await assertActorExists(actorId);
  // Filtering on the current status makes a double click or a race a no-op instead of a repeat.
  // isOpen changes together with status, in this one update.
  const updated = await Incident.findOneAndUpdate(
    { _id: id, status: rule.from },
    {
      $set: { status: rule.to, [rule.timestamp]: now, isOpen: rule.to !== 'resolved' },
      $push: { timeline: { type: rule.to, at: now, actor: actorId } },
    },
    { new: true },
  ).lean();
  return updated ?? throwNotFoundOrInvalid(id, action);
}

export function acknowledgeIncident(id, actorId, now = new Date()) {
  return transition('acknowledge', id, actorId, now);
}

export function resolveIncident(id, actorId, now = new Date()) {
  return transition('resolve', id, actorId, now);
}

export async function addNote(id, actorId, text, now = new Date()) {
  await assertActorExists(actorId);
  const updated = await Incident.findByIdAndUpdate(
    id,
    { $push: { timeline: { type: 'note_added', at: now, actor: actorId, text } } },
    { new: true },
  ).lean();
  if (!updated) throw new AppError(404, 'NOT_FOUND', 'Incident not found');
  return updated;
}
