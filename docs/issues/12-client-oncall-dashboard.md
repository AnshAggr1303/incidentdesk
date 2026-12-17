# feat(client): on-call page and dashboard page

## Scope
- On-call page: who's on call now, ordered rotation members, shift length, escalation minutes; add-user form; edit rotation form (order, shiftHours, startsAt, escalationMinutes).
- Dashboard page: open-by-severity tiles, MTTA and MTTR (minutes, "—" when null), noisiest services table, window selector (1/7/30 days). No chart library.

## Acceptance criteria
- [ ] Loading / error / empty states on both pages.
- [ ] Changing the rotation updates "on call now" immediately.
