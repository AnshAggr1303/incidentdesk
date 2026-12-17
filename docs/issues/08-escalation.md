# feat(escalation): reassign unacknowledged incidents to the next person

## Scope
- `escalateOverdue(now)` in `services/escalation.service.js`: find `status: triggered` incidents with `assignedAt <= now - escalationMinutes`; for each, conditional update `{ _id, status: 'triggered', assignedAt: <old> }` → next member, `assignedAt: now`, `escalationLevel + 1`, timeline `escalated`. Unassigned triggered incidents get assigned to the current on-call.
- `jobs/escalationWorker.js`: `start()`/`stop()` running `escalateOverdue` every `ESCALATION_CHECK_SECONDS`; started in `server.js`, stopped on shutdown, never started in tests.

## Acceptance criteria
- [ ] Tests with an injected `now`: not yet overdue → untouched; overdue → next member + timeline; acknowledged in the meantime → untouched; single-member rotation → stays with the same person, level still increments; wraps around the rotation.
- [ ] Known limitation documented: in-process worker, pauses if the host sleeps.
