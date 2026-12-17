# feat(alerts): group repeat alerts into the open incident

## Goal
A repeat alert for the same service + title must not create a second open incident.

## Scope
- In the alert service: atomically `findOneAndUpdate({ dedupKey, isOpen: true }, { $inc: { alertCount: 1 }, $set: { lastSeenAt: now } })`. Found → 200 `{ incident, created: false }`, no timeline entry.
- Not found → create (issue #4 path). If the create hits E11000 on the partial unique index (two alerts raced), retry the update once.
- A resolved incident (`isOpen: false`) never absorbs new alerts.

## Acceptance criteria
- [ ] Tests: second identical alert → 200, `alertCount: 2`, still one incident; different casing/whitespace groups together; different title → new incident; incident with `isOpen: false` → new incident created.
- [ ] Test that fires two identical alerts with `Promise.all` and ends with exactly one open incident.
- [ ] PR explains the partial unique index and the race it prevents.
