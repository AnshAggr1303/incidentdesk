const HOUR_MS = 60 * 60 * 1000;

// Pure: takes a rotation and a time, so tests control the clock.
export function getOnCallMember(rotation, now = new Date()) {
  const { members, shiftHours, startsAt } = rotation;
  if (members.length === 0 || now < startsAt) return null;
  const shiftsElapsed = Math.floor((now - startsAt) / (shiftHours * HOUR_MS));
  return members[shiftsElapsed % members.length];
}

// Wraps around, so the last person escalates to the first.
export function getNextMember(rotation, currentUserId) {
  const { members } = rotation;
  if (members.length === 0) return null;
  const index = members.findIndex((id) => String(id) === String(currentUserId));
  return members[(index + 1) % members.length];
}
