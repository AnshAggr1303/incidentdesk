# feat(api): central error handling and request validation

## Goal
One consistent error shape and status code for every failure, before any feature exists.

## Scope
- `utils/AppError.js` (status, code, message, details).
- `middleware/validate.js`: takes zod schemas for `body`, `params`, `query`; failure → 400 `VALIDATION_ERROR` with field details. Shared `objectId` schema.
- `middleware/notFound.js` → 404 `NOT_FOUND` for unknown routes.
- `middleware/errorHandler.js`: AppError → its status; Mongo duplicate key (E11000) → 409 `CONFLICT`; anything else → 500 `INTERNAL_ERROR` with no stack trace or Mongo message leaked (log it server-side).
- Response shape: `{ "error": { "code", "message", "details" } }`.

## Acceptance criteria
- [ ] Tests: unknown route → 404 shape; invalid body on a test-only route → 400 with field details; thrown unknown error → 500 with generic message.
- [ ] Malformed JSON body → 400, not 500.
- [ ] No try/catch in controllers (Express 5 forwards async errors).
