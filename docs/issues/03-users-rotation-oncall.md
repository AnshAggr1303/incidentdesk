# feat(oncall): users, rotation and who-is-on-call

## Goal
Know who is on call at any moment.

## Scope
- `User` model (name, unique lowercased email) and `Rotation` model (members ordered refs, shiftHours, startsAt, escalationMinutes), as in CLAUDE.md section 6.
- `POST /api/users`, `GET /api/users`.
- `GET /api/rotation` → rotation with populated members and `onCallNow`; `PUT /api/rotation` upserts the single rotation document (validate member ids exist).
- Pure function `getOnCallMember(rotation, now)` in `services/oncall.service.js`: `members[floor((now - startsAt) / shift) % n]`; returns null for no members or `now < startsAt`. Plus `getNextMember(rotation, currentUserId)` for escalation (wraps around).
- `npm run seed -w server`: 4 demo users + a rotation.

## Acceptance criteria
- [ ] Unit tests for `getOnCallMember` at shift boundaries, wrap-around, empty rotation, and before `startsAt`; unit tests for `getNextMember`.
- [ ] Duplicate email → 409; unknown member id in rotation → 400.
- [ ] Integration tests for all four endpoints.
