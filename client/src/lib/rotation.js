const HOUR_MS = 60 * 60 * 1000;

// Only used to show when the current shift ends; who is on call still comes from the server.
export function shiftEnds(rotation, now = new Date()) {
  const start = new Date(rotation.startsAt);
  if (now < start) return null;
  const length = rotation.shiftHours * HOUR_MS;
  const shiftsElapsed = Math.floor((now - start) / length);
  return new Date(start.getTime() + (shiftsElapsed + 1) * length);
}

export function formatClock(date) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function nextUp(rotation) {
  const index = rotation.members.findIndex((m) => m._id === rotation.onCallNow?._id);
  if (index === -1) return null;
  return rotation.members[(index + 1) % rotation.members.length];
}
