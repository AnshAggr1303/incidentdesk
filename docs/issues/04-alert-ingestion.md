# feat(alerts): ingest alerts and create auto-assigned incidents

## Goal
`POST /api/alerts` turns an alert into an incident owned by whoever is on call.

## Scope
- `Incident` model exactly as CLAUDE.md section 6 (embedded timeline, all three indexes).
- `POST /api/alerts` body `{ service, title, severity, source? }` validated (severity in critical|high|medium|low; length limits).
- Creates an incident: status `triggered`, `isOpen: true`, `dedupKey`, `alertCount: 1`, `lastSeenAt`, timeline `created`.
- Assigns `getOnCallMember(rotation, now)`: sets `assignee`, `assignedAt`, timeline `assigned`. Nobody on call → unassigned, no error.
- Response 201 `{ incident, created: true }`.

## Acceptance criteria
- [ ] Tests: valid alert → 201 with assignee = on-call user; invalid severity → 400; no rotation → incident created unassigned.
- [ ] `dedupKey` is trimmed + lowercased `service::title`.
