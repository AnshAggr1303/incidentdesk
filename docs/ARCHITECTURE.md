# Architecture

```mermaid
flowchart LR
  Client[React client] -->|/api| API[Express API]
  API --> Services[Services]
  Services --> DB[(MongoDB)]
  Worker[Escalation worker] --> Services
```

More detail (services, escalation worker, data model) is added as those pieces land.

## Data model so far

- **User**: referenced (not embedded) by the rotation, so one person can be renamed in one place.
- **Rotation**: a single document with ordered `members`. "On call now" is computed from `startsAt` and `shiftHours` by `getOnCallMember`, never stored, so it can't go stale.
- **Incident**: the timeline is embedded because it is always read with its incident and never queried alone. Repeat alerts don't add timeline entries, so the document can't grow without limit. A partial unique index on `dedupKey` (only where `isOpen: true`) stops two simultaneous alerts creating duplicate open incidents.

## Request flow: alert ingestion

`POST /api/alerts` → `validate` (zod) → `alert.controller` → `alert.service.ingestAlert` → read rotation, `getOnCallMember` → conditional update on the open incident (found → 200 grouped) else `Incident.create` (timeline: created, assigned) → 201. If two alerts race, the partial unique index rejects the loser's create (E11000) and it retries the update once.

## Request flow: lifecycle

`POST /api/incidents/:id/acknowledge` → `validate` → `lifecycle.service.transition` → `findOneAndUpdate({ _id, status: from })` sets status, timestamp, `isOpen` and pushes the timeline entry in one update. No match means 404 (no such incident) or 409 (wrong current status).

## Escalation

`escalationWorker` runs `escalateOverdue(now)` every `ESCALATION_CHECK_SECONDS`. It finds `triggered` incidents whose `assignedAt` is older than the rotation's `escalationMinutes` and moves each to the next member with a conditional update (matching the old `assignedAt`), logging an `escalated` timeline entry.

## Dashboard

`GET /api/dashboard` runs one aggregation with `$facet`, so four sub-pipelines (open by severity, MTTA, MTTR, noisiest services) share one round trip to Mongo.
