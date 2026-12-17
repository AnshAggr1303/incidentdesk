# Architecture

```mermaid
flowchart LR
  Client[React client] -->|/api| API[Express API]
  API --> DB[(MongoDB)]
```

More detail (services, escalation worker, data model) is added as those pieces land.

## Data model so far

- **User**: referenced (not embedded) by the rotation, so one person can be renamed in one place.
- **Rotation**: a single document with ordered `members`. "On call now" is computed from `startsAt` and `shiftHours` by `getOnCallMember`, never stored, so it can't go stale.
