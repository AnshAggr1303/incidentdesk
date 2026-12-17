# feat(incidents): acknowledge, resolve and notes with a strict lifecycle

## Scope
- `POST /api/incidents/:id/acknowledge` `{ actorId }`, `POST /api/incidents/:id/resolve` `{ actorId }`.
- Allowed transitions only: triggered → acknowledged → resolved. Implement as a small transition map plus a conditional `findOneAndUpdate({ _id, status: from }, …)` that sets status, timestamps, `isOpen` (false on resolve) and pushes the timeline entry in one update.
- Null result → 404 if the incident doesn't exist, else 409 `INVALID_TRANSITION` naming the current status.
- `POST /api/incidents/:id/notes` `{ actorId, text }` → pushes `note_added`; allowed in any status; 201.
- `actorId` must be an existing user (400 otherwise).

## Acceptance criteria
- [ ] Tests: happy path through all states; triggered → resolve → 409; double acknowledge → 409; resolve sets `isOpen: false` and a later identical alert creates a new incident; note on resolved incident works; empty note → 400.
