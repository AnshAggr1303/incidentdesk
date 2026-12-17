# CLAUDE.md — IncidentDesk

Read this fully before starting any task. These rules beat your defaults.

## 1. What this is

IncidentDesk is a small incident and on-call manager, built with MERN as an internship take-home.
Alerts come in through an API. Repeat alerts are grouped into one open incident. The incident goes to whoever is on call, escalates if nobody acknowledges it, and keeps a timeline of everything that happened.

The author has to explain every line in an interview. So keep everything **small, explicit and boring**: code a careful student engineer would write, not a framework.

## 2. Scope (the whole thing, nothing more)

1. `POST /api/alerts` ingestion, validated
2. Grouping: same service + title while an incident is open → bump `alertCount` and `lastSeenAt`, don't create a new incident
3. Strict lifecycle `triggered → acknowledged → resolved`. Any other transition → 409
4. On-call rotation: new incidents auto-assign to whoever is on call now
5. Escalation: still `triggered` N minutes after assignment → reassign to the next person, logged
6. Timeline of every event
7. Notes on incidents
8. Dashboard: open incidents by severity, MTTA, MTTR, noisiest services (one aggregation)
9. React UI: incident list with filters, incident detail (timeline + actions), on-call page, dashboard, "Simulate alert" button

Stretch (only if the user opens an issue for it): JWT auth.
**Never add features, endpoints, pages, or config options that aren't in an issue.** If something seems missing, write it under "Known limitations" in the PR. Don't build it.

## 3. Stack and dependencies

- Node 22 (`.nvmrc`), **JavaScript (ESM)**, npm workspaces (`server/`, `client/`)
- Local DB: `docker compose up -d` runs MongoDB 7 only (see `docker-compose.yml`). Tests never need it.
- Server: `express@5` (async errors reach the error handler automatically, so no asyncHandler wrapper), `mongoose@8`, `zod`, `dotenv`, `cors`
- Server dev: `jest`, `supertest`, `mongodb-memory-server`
- Client: Vite + React 18 + `react-router-dom`. Plain CSS (one `styles.css`). Plain `fetch` through `src/api/client.js`
- Root dev: `eslint` (flat config), `prettier`

**No other dependencies** unless an issue says so. A new dependency needs one line in the PR explaining why the standard library or existing code can't do the job. No UI kits, no chart libraries, no state managers, no lodash, no axios.

## 4. Commands

```bash
docker compose up -d        # local MongoDB on :27017
npm install                 # root, installs both workspaces
npm run dev                 # server (watch) + client (vite)
npm run lint                # eslint, whole repo
npm run format:check        # prettier --check
npm run format              # prettier --write
npm test -w server          # jest (uses mongodb-memory-server, no real DB needed)
npm run build -w client     # vite build
npm run seed -w server      # demo users + rotation
```

Jest runs in ESM mode: `node --experimental-vm-modules node_modules/jest/bin/jest.js`. Don't switch to CommonJS or Babel.

Before every push, run: `npm run lint && npm run format:check && npm test -w server && npm run build -w client`. All four must pass locally.

## 5. Folder structure

```
server/src/
  app.js              # builds the express app (no listen) → imported by tests
  server.js           # connect DB, listen, start escalation worker
  config/env.js       # read + validate env with zod, export frozen config
  db.js
  models/             # Incident.js, User.js, Rotation.js
  validation/         # zod schemas, one file per resource
  middleware/         # validate.js, errorHandler.js, notFound.js
  routes/             # <resource>.routes.js + index.js mounting under /api
  controllers/        # thin: read req → call service → send res
  services/           # all business logic; no req/res here
  jobs/escalationWorker.js
  utils/AppError.js
server/tests/         # *.test.js + setup.js
server/scripts/seed.js
client/src/
  api/client.js       # fetch wrapper, throws on non-2xx with server's error message
  hooks/useApi.js     # { data, error, loading, reload }
  pages/              # IncidentList, IncidentDetail, OnCall, Dashboard
  components/         # small, presentational
docs/                 # PROGRESS.md, ARCHITECTURE.md, STUDY_GUIDE.md
```

Layer rules: routes → controllers → services → models. Controllers never touch models directly. Services never see `req`/`res`. Logic that depends on time takes `now` as a parameter (default `new Date()`), so tests can control the clock.

## 6. Data model (don't change it without an issue)

- **User**: `name`, `email` (unique, lowercased).
- **Rotation** (one document): `members` (ordered `[ObjectId → User]`), `shiftHours`, `startsAt`, `escalationMinutes`.
  On call now = `members[floor((now − startsAt) / shiftHours) % members.length]`. This is **computed, never stored**.
- **Incident**: `service`, `title`, `severity` (`critical|high|medium|low`), `source`, `status`, `dedupKey` (`service::title`, trimmed and lowercased), `isOpen`, `alertCount`, `lastSeenAt` (first seen = `createdAt`), `assignee` (ref User), `assignedAt`, `escalationLevel`, `acknowledgedAt`, `resolvedAt`, `timeline` (**embedded**), timestamps.
  - Timeline entry: `{ type, at, actor (ref User | null = system), to (ref User, for assigned/escalated), text (notes) }`.
    Types: `created | assigned | acknowledged | escalated | resolved | note_added`.
  - Repeat alerts only update `alertCount` and `lastSeenAt`. They **don't** push timeline entries, because that would let a noisy alert grow the document without limit.
  - Notes are `note_added` timeline entries. There's no separate collection.
- Indexes: unique partial index on `{ dedupKey: 1 }` where `isOpen: true` (this guards against duplicate open incidents when two alerts arrive at once); `{ status: 1, severity: 1, createdAt: -1 }` (list filters); `{ status: 1, assignedAt: 1 }` (escalation scan); unique `email` on User.
- `isOpen` is set **only** inside the lifecycle service, together with `status`, in the same update.

## 7. API conventions

- JSON in and out. Everything lives under `/api`. Resources are plural nouns. Actions with side effects are POST sub-routes (`/incidents/:id/acknowledge`), not a generic PATCH of `status`.
- Validate `body`, `params` and `query` with zod via `middleware/validate.js` before the controller runs. An invalid ObjectId → 400, not a Mongoose CastError → 500.
- Throw `new AppError(status, code, message, details?)` from services. The central `errorHandler` turns every error into:
  ```json
  { "error": { "code": "INVALID_TRANSITION", "message": "Cannot resolve an incident that is triggered", "details": null } }
  ```
  Codes: `VALIDATION_ERROR` 400, `NOT_FOUND` 404, `INVALID_TRANSITION` 409, `CONFLICT` 409 (duplicate key), `INTERNAL_ERROR` 500 (never leak stack traces or Mongo messages).
- Status codes: 201 for create, 200 for read/update/grouped alert, 204 only if there's truly no body.
- Lists are paginated: `?page=1&limit=20` (max 100). Response: `{ data, page, limit, total }`.
- State changes must be atomic: use a conditional update (`findOneAndUpdate({ _id, status: from }, …)`) so a double-click or a race can't apply a transition twice.

## 8. Code style

- Small files (aim for under 150 lines) and small functions. Name things for what they mean (`findOnCallUser`, not `getData`).
- Comments: short, and explain **why**, not what. No comment banners, no commented-out code, no TODOs left in merged code (record them in PROGRESS.md).
- No abstractions for things used once. No base classes, generic repositories, DI containers, or "utils" grab-bags.
- `async/await` only. No `.then` chains. No `console.log` left in code (one startup log line in `server.js` is fine).
- Config comes only from `config/env.js`. Never read `process.env` anywhere else. Keep `server/.env.example` in sync with it.
- Deploy-ready from day one (never actually deploy): `GET /api/health`; CORS origin from `CLIENT_ORIGIN`; client reads `VITE_API_URL`; `server.js` handles `SIGTERM`/`SIGINT` by stopping the escalation worker, closing the HTTP server and the Mongo connection.
- React: function components and hooks. Every data view handles **loading, error, and empty** states (shared `StateView` component). Disable action buttons while a request is in flight.

## 9. Testing

- Every issue that adds server behaviour adds tests in the same PR.
- Unit tests for pure logic (on-call calculation, transition rules, next escalation target). Integration tests through `supertest` against `app.js` with `mongodb-memory-server` for every endpoint: the happy path, plus at least one validation failure and one business-rule failure where there is one.
- Tests are independent: clear collections in `afterEach`. Control time by passing `now`. Never use `setTimeout` waits in tests.
- Don't start the escalation worker in tests. Test `escalateOverdue(now)` directly.
- **Never delete, skip (`.skip`, `xit`), or weaken a test to make CI pass.** Fix the code, or stop and record the problem.

## 10. Git and GitHub workflow (follow it exactly)

The user drives this with the `/ship-issue` command (`.claude/commands/ship-issue.md`). GitHub issues are the source of truth for scope; `docs/issues/` holds the original specs. Work through the GitHub issues **in number order, one at a time**:

1. `git checkout main && git pull`
2. `git checkout -b <type>/<issue#>-<slug>`, e.g. `feat/4-alert-grouping`. Types: `feat`, `fix`, `test`, `chore`, `docs`.
3. Implement plus tests. Small commits with Conventional Commit messages (`feat(alerts): group repeat alerts into open incident`).
4. Run the full local check (section 4).
5. Update `docs/PROGRESS.md` (what was done, decisions, anything deferred) in the same branch.
6. `git push -u origin <branch>` and `gh pr create` using the template below. The body must contain `Closes #<issue#>`.
7. `gh pr checks <pr#> --watch --fail-fast`
8. If CI is red: read the logs (`gh run view --log-failed`), fix on the same branch, push, watch again. After 3 failed attempts, stop working on this issue, comment on the PR with what's failing, record it in PROGRESS.md as BLOCKED, and **stop the run**. Don't continue to later issues, because they depend on this one.
9. If green: `gh pr merge <pr#> --squash --delete-branch`.
10. Go to the next issue.

Aim to keep each PR under about 400 changed lines (excluding the lockfile). If an issue turns out bigger, split it and note why.

### Hard rules (never break these)

- **Never merge a PR whose CI isn't green.** Never use `gh pr merge --admin` or anything else that bypasses branch protection.
- **Never push directly to `main`. Never force-push `main`.** Never rewrite history on `main`.
- Never disable lint rules, CI steps or tests to get to green.
- Never commit `.env`, secrets, `node_modules`, or build output.
- Never change git config, the git author identity, the remote, repo settings, or branch protection.
- Keep Claude Code's default attribution (the `Co-Authored-By` trailer and PR footer). The author wants AI contributions visible and will disclose them in the README.
- Running unattended: don't stop to ask questions. Make the simplest reasonable choice, write it under "Decisions" in the PR, and continue, unless it would break a rule in this file.

## 11. PR description template

```markdown
Closes #<n>

## What changed
<2–4 bullets>

## How it works
<Plain-English walkthrough of the flow, naming files and functions in the order a request hits them.>

## Why this design
<The choice made, the alternative considered, and why this one fits a small app.>

## Key concepts
<1–3 concepts a reviewer should understand (e.g. partial unique index, conditional update), each with a short explanation and an analogy.>

## Decisions & assumptions
<Anything decided without asking.>

## How to test manually
<Exact curl commands or UI clicks, and the expected result.>

## Tests added
<List of test cases.>

## Known limitations
<Honest list, or "None for this change".>

## Likely interview questions
1. <question> — <short answer>
2. …
```

## 12. Docs to maintain

- `docs/PROGRESS.md`: a dated log per merged PR, plus BLOCKED items and deferred ideas.
- `docs/ARCHITECTURE.md`: Mermaid diagram (client → API → services → Mongo, plus the escalation worker), data model with embed vs. reference reasoning, request flow for alert ingestion. Update it when a PR changes any of these.
- `docs/STUDY_GUIDE.md`: written in the final issue only.
- Don't write README sections about the AI-tools experience or the Code0 log. The author writes those himself.
