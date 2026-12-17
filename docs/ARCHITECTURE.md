# Architecture

```mermaid
flowchart LR
  Client[React client] -->|/api| API[Express API]
  API --> Services[Services]
  Services --> DB[(MongoDB)]
  Worker[Escalation worker] --> Services
```

Layers: routes → controllers → services → models. Controllers read the request and send the response; all business logic lives in services; time-dependent logic takes `now` so tests control the clock.

## Data model

```mermaid
erDiagram
  USER ||--o{ INCIDENT : "assignee"
  ROTATION }o--o{ USER : "members (ordered)"
  INCIDENT ||--o{ TIMELINE_ENTRY : "embeds"
```

### Embed vs. reference

- **User**: referenced (not embedded) by the rotation, so one person can be renamed in one place.
- **Rotation**: a single document with ordered `members`. "On call now" is computed from `startsAt` and `shiftHours` by `getOnCallMember`, never stored, so it can't go stale.
- **Incident**: the timeline is embedded because it is always read with its incident and never queried alone. Repeat alerts don't add timeline entries, so the document can't grow without limit. A partial unique index on `dedupKey` (only where `isOpen: true`) stops two simultaneous alerts creating duplicate open incidents.

## Request flow: alert ingestion

```mermaid
sequenceDiagram
  participant C as Client
  participant R as Route + validate
  participant S as alert.service
  participant M as MongoDB
  C->>R: POST /api/alerts
  R->>S: ingestAlert(alert, now)
  S->>M: findOneAndUpdate({ dedupKey, isOpen: true }, $inc alertCount)
  alt open incident found
    M-->>S: updated incident
    S-->>C: 200 { incident, created: false }
  else none
    S->>M: find rotation, getOnCallMember
    S->>M: Incident.create (created, assigned)
    M-->>S: incident (or E11000 if a race lost)
    S-->>C: 201 { incident, created: true }
  end
```

`POST /api/alerts` → `validate` (zod) → `alert.controller` → `alert.service.ingestAlert` → read rotation, `getOnCallMember` → conditional update on the open incident (found → 200 grouped) else `Incident.create` (timeline: created, assigned) → 201. If two alerts race, the partial unique index rejects the loser's create (E11000) and it retries the update once.

## Request flow: lifecycle

`POST /api/incidents/:id/acknowledge` → `validate` → `lifecycle.service.transition` → `findOneAndUpdate({ _id, status: from })` sets status, timestamp, `isOpen` and pushes the timeline entry in one update. No match means 404 (no such incident) or 409 (wrong current status).

## Escalation

`escalationWorker` runs `escalateOverdue(now)` every `ESCALATION_CHECK_SECONDS`. It finds `triggered` incidents whose `assignedAt` is older than the rotation's `escalationMinutes` and moves each to the next member with a conditional update (matching the old `assignedAt`), logging an `escalated` timeline entry.

## Dashboard

`GET /api/dashboard` runs one aggregation with `$facet`, so four sub-pipelines (open by severity, MTTA, MTTR, noisiest services) share one round trip to Mongo.

### Escalation design

The worker is a plain `setInterval` in the server process (started in `server.js`, stopped on SIGTERM/SIGINT, never started in tests). Each tick calls `escalateOverdue(now)`, which is the unit under test. The next person comes from `getNextMember`, which wraps around. The update filters on `status: 'triggered'` and the old `assignedAt`, so an incident acknowledged a moment ago, or already escalated by another run, is skipped. The trade-off is that it is in-process: it pauses if the host sleeps, and a separate scheduler would be the production step.

## Authentication

`POST /api/auth/login` checks the password (`scrypt` hash with a random salt, compared with `timingSafeEqual`) and returns a JWT signed with `JWT_SECRET` (8 hours, `{ sub: userId }`). `requireAuth` verifies the Bearer token, loads the user onto `req.user` and is mounted on every `/api` route except `/health` and `/auth/login`. `POST /api/alerts` uses `requireAuthOrApiKey`, which also accepts a shared `X-API-Key` so monitoring tools can post without a login. Lifecycle actions take the actor from `req.user`, never from the request body.
