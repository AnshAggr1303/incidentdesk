# Progress log

One entry per merged PR: date, issue, what was done, decisions, anything deferred.
BLOCKED items and deferred ideas go at the bottom.

## Log

- 2026-12-17: Repo bootstrapped: CLAUDE.md, CI workflow, PR template, Claude Code settings, `/ship` command, issue specs.
- 2026-12-17: #1 Scaffold: npm workspaces, ESLint/Prettier, Express 5 app + `/api/health`, zod env config, graceful shutdown, Jest ESM + mongodb-memory-server, Vite React shell, ARCHITECTURE stub. Decisions: `dev` runs server and client with a shell `&` (no extra dependency); Prettier ignores `docs/issues`, `CLAUDE.md`, `.claude`, `scripts` and `docker-compose.yml` so spec files stay untouched.
- 2026-12-17: #2 Errors and validation: `AppError`, `validate` middleware (parsed values on `req.validated` because Express 5 `req.query` is read-only), `notFound`, `errorHandler` (AppError, malformed JSON → 400, E11000 → 409, else generic 500 logged to stderr), shared `objectId` schema.

## Blocked

_None._

## Deferred ideas

_None._
