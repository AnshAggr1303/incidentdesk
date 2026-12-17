# feat(client): incident detail with timeline, actions and notes

## Scope
- Detail page: header with severity, status, service, title, assignee, alert count, escalation level.
- Timeline component in time order with readable event text.
- Acknowledge / Resolve buttons shown only when the transition is valid; error message from the API shown on failure (for example a 409).
- "Acting as" user picker (from `GET /api/users`, kept in component state) used as `actorId`.
- Note form with validation and a disabled state while saving.

## Acceptance criteria
- [ ] Every action updates the page without a full reload.
- [ ] 404 for an unknown id shows a friendly not-found state.
