import { escalateOverdue } from '../services/escalation.service.js';

let timer = null;

async function tick() {
  try {
    await escalateOverdue(new Date());
  } catch (err) {
    // A failed run must not kill the process; the next tick tries again.
    process.stderr.write(`Escalation run failed: ${err.stack ?? err}\n`);
  }
}

export function start(intervalSeconds) {
  if (timer) return;
  timer = setInterval(tick, intervalSeconds * 1000);
}

export function stop() {
  clearInterval(timer);
  timer = null;
}
