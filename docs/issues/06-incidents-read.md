# feat(incidents): list with filters and pagination, and detail

## Scope
- `GET /api/incidents?status&severity&service&page&limit` → `{ data, page, limit, total }`, newest first, `limit` max 100, default 20. Timeline excluded from list items.
- `GET /api/incidents/:id` → full incident, `assignee` and timeline `actor`/`to` populated with name + email.

## Acceptance criteria
- [ ] Tests: each filter, combined filters, pagination math, limit > 100 → 400, invalid id → 400, unknown id → 404.
