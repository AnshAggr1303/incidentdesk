# Progress log

One entry per merged PR: date, issue, what was done, decisions, anything deferred.
BLOCKED items and deferred ideas go at the bottom.

## Log

- 2026-12-17: Repo bootstrapped: CLAUDE.md, CI workflow, PR template, Claude Code settings, `/ship` command, issue specs.
- 2026-12-17: #1 Scaffold: npm workspaces, ESLint/Prettier, Express 5 app + `/api/health`, zod env config, graceful shutdown, Jest ESM + mongodb-memory-server, Vite React shell, ARCHITECTURE stub. Decisions: `dev` runs server and client with a shell `&` (no extra dependency); Prettier ignores `docs/issues`, `CLAUDE.md`, `.claude`, `scripts` and `docker-compose.yml` so spec files stay untouched.
- 2026-12-17: #2 Errors and validation: `AppError`, `validate` middleware (parsed values on `req.validated` because Express 5 `req.query` is read-only), `notFound`, `errorHandler` (AppError, malformed JSON → 400, E11000 → 409, else generic 500 logged to stderr), shared `objectId` schema.
- 2026-12-17: #3 Users, rotation, on-call: `User`/`Rotation` models, `POST/GET /api/users` (paginated), `GET/PUT /api/rotation` (404 until one exists; PUT upserts the single document and 400s on unknown members), pure `getOnCallMember`/`getNextMember`, `npm run seed -w server`. `routes/index.js` now mounts `/api` and owns `/health`.
- 2026-12-17: #4 Alert ingestion: `Incident` model (embedded timeline, partial unique `dedupKey` index and the two query indexes), `POST /api/alerts` → 201 `{ incident, created: true }`, auto-assign to on-call (unassigned if no rotation). Repeat alerts for an open incident currently hit the unique index (409); grouping comes in #5.
- 2026-12-17: #5 Alert grouping: `ingestAlert` first does an atomic conditional `findOneAndUpdate` on `{ dedupKey, isOpen: true }` (200, `created: false`, no timeline entry); otherwise creates (201). On E11000 from a race it retries the update once. Race test uses 5 parallel alerts.
- 2026-12-17: #6 Incident reads: `GET /api/incidents` (filters `status`, `severity`, `service`; paginated; newest first; timeline excluded) and `GET /api/incidents/:id` (assignee and timeline `actor`/`to` populated with name + email). Service filter is an exact match on the stored service name.
- 2026-12-17: #7 Lifecycle and notes: `POST /incidents/:id/acknowledge|resolve` (`{ actorId }`) via a `TRANSITIONS` map and one conditional `findOneAndUpdate` that sets status, timestamp, `isOpen` and pushes the timeline entry together; null result → 404 or 409 `INVALID_TRANSITION`. `POST /incidents/:id/notes` → 201. Unknown `actorId` → 400. Actions return the updated incident (timeline not populated).
- 2026-12-17: #8 Escalation: `escalateOverdue(now)` (conditional update on `status: triggered` + old `assignedAt`; next member, `escalationLevel + 1`, `escalated` entry; unassigned triggered incidents get the current on-call) and `jobs/escalationWorker.js` (`start`/`stop`, started in `server.js`, stopped on shutdown). Decision: the escalation delay comes from `rotation.escalationMinutes`; the `ESCALATION_MINUTES` env var is not used yet (only listed in `.env.example` per #1). Known limitation: in-process worker; it pauses if the host sleeps and would double-run if the server is scaled to several instances (the conditional update keeps that safe).
- 2026-12-17: #9 Dashboard: `GET /api/dashboard?days=7` (1–90) via one `Incident.aggregate` with `$facet`. Decisions: open-by-severity counts everything open right now (ignores the window); MTTA/MTTR and noisiest services use incidents created in the window; averages are rounded to 2 decimals; ties in noisiest services break by service name.
- 2026-12-17: #10 Client shell + incident list: router, nav, `api/client.js` (`api.get/post/put`, throws the server's error message), `useApi`, `StateView`, `Badge`, incident list with status/severity filters, pagination and a "Simulate alert" button. On-call and Dashboard are placeholders; the detail route arrives in #11 (row links 404 until then).
- 2026-12-17: #11 Incident detail: header, `Timeline`, Acknowledge/Resolve button (only the valid one is shown), "Acting as" picker (component state, defaults to the first user), `NoteForm`. After any action the page re-fetches the incident. `api/client.js` errors now carry `status`, so a 404 shows a not-found page.
- 2026-12-17: #12 On-call and Dashboard pages: on-call-now, ordered members, shift/escalation info, add-user form, rotation editor (reorder, add, remove, shift hours, start time, escalation minutes); dashboard with severity tiles, MTTA/MTTR ("—" when null), noisiest services table and a 1/7/30 day window. A 404 from `GET /api/rotation` is shown as the empty state. The "Placeholder" page is removed.
- 2026-12-17: #13 Docs: README (setup, API table, known limitations, deployment plan, empty sections left for the author), final ARCHITECTURE (data model, ingestion sequence, escalation design), STUDY_GUIDE. Optional #14 (Docker) is not shipped by `all`; the README deployment section says so.
- 2026-12-17: Smoke test of the real app (Mongo via Docker, real server, Vite): see `docs/SMOKE_TEST.md`. All checks passed.
- 2026-12-17: Chore: root `dev` script now uses `concurrently` (a bare `&` could leave the server running after Ctrl+C); removed the unused `ESCALATION_MINUTES` from config, `.env.example` and README (the rotation's `escalationMinutes` is the setting). This supersedes the #1 and #8 notes about them.
- 2026-12-17: README screenshots (`docs/screenshots/01–04`) captured with headless Chrome from the running app (demo data made via curl; no new dependencies). This was also the first time the pages were rendered in a browser; all four loaded real data.
- 2026-12-17: Client restyle to `docs/design/` (dark sidebar layout, pills, avatars, timeline icons, summary cards, dashboard bars). Data flow, hooks, routes, API calls and loading/error/empty states unchanged; no server or dependency changes (Inter and JetBrains Mono load from Google Fonts). The four incident-list cards use existing endpoints: Open and Critical from `/api/dashboard`, Unacknowledged from the `status=triggered` list total, and Resolved (7 days) counted client-side from the 100 newest resolved incidents. README screenshots retaken; README AI sections now link to `docs/AI_DEVELOPMENT.md`.
- 2026-12-17: Authentication. Server: `passwordHash` on `User` (`select: false`, stripped from `toObject`), scrypt hashing in `password.service.js`, `POST /api/auth/login` and `GET /api/auth/me`, `requireAuth` on every route except `/health` and login, `requireAuthOrApiKey` for `POST /api/alerts`, actor taken from `req.user` (no `actorId` in bodies), required `password` (min 8) on `POST /api/users`, `JWT_SECRET` and `ALERTS_API_KEY` in config and `.env.example`, seed password `incidentdesk-demo`. Client: login page, `AuthContext` (session in localStorage), Bearer header and 401 → sign out in `api/client.js`, protected routes, "Acting as" removed, user card with Log out in the sidebar. New dependency: `jsonwebtoken` (Node has no built-in JWT). Resolves the "no auth" limitation; new limitations: no login rate limiting, token in localStorage. Existing tests log in through `tests/helpers.js`.

## Bugs found and fixed

_None. The smoke test of 2026-12-17 found no bugs._

## Blocked

_None._

## Deferred ideas

_None._
