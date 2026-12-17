# IncidentDesk

A small incident and on-call manager built with MongoDB, Express, React and Node.

## Problem

When a monitoring tool fires the same alert fifty times, nobody wants fifty tickets. IncidentDesk takes alerts through an API, groups repeats into one open incident, hands it to whoever is on call, escalates it if nobody acknowledges it, and keeps a timeline of everything that happened.

## Features

- `POST /api/alerts` ingestion with validation
- Grouping: same service + title while an incident is open bumps `alertCount` instead of creating a new incident
- Strict lifecycle `triggered → acknowledged → resolved` (anything else is a 409)
- On-call rotation; new incidents are assigned to whoever is on call now
- Escalation to the next person if an incident is still `triggered` after N minutes
- Timeline of every event, and notes on incidents
- Dashboard: open incidents by severity, MTTA, MTTR, noisiest services
- React UI: incident list with filters, incident detail, on-call page, dashboard, "Simulate alert" button

## Tech stack

Node 22 (ESM), Express 5, Mongoose 8, zod, React 18, Vite, react-router-dom. Jest, Supertest and mongodb-memory-server for tests. ESLint and Prettier. npm workspaces (`server/`, `client/`).

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the data model and request flows.

```mermaid
flowchart LR
  Client[React client] -->|/api| API[Express API]
  API --> Services[Services]
  Services --> DB[(MongoDB)]
  Worker[Escalation worker] --> Services
```

## Setup and run

You need Node 22 (`.nvmrc`) and Docker (for a local MongoDB).

```bash
docker compose up -d                    # MongoDB on :27017
npm install                             # installs both workspaces
cp server/.env.example server/.env      # then edit if needed
npm run seed -w server                  # 4 demo users + a rotation
npm run dev                             # server on :4000, client on :5173
```

Open http://localhost:5173 and sign in with a seeded user (see [Authentication](#authentication)), then click "Simulate alert". Check the API with `curl localhost:4000/api/health`.

### Environment variables

| File                 | Variable                   | Meaning                                                     |
| -------------------- | -------------------------- | ----------------------------------------------------------- |
| `server/.env`        | `PORT`                     | API port (default 4000)                                     |
| `server/.env`        | `MONGODB_URI`              | Mongo connection string (required; server exits without it) |
| `server/.env`        | `CLIENT_ORIGIN`            | Allowed CORS origin                                         |
| `server/.env`        | `JWT_SECRET`               | Signs login tokens; required, at least 32 characters        |
| `server/.env`        | `ALERTS_API_KEY`           | Key monitoring tools send in `X-API-Key`; required          |
| `server/.env`        | `ESCALATION_CHECK_SECONDS` | How often the escalation worker runs                        |
| `client/.env` / host | `VITE_API_URL`             | API base URL; empty in dev (Vite proxies `/api`)            |

## Tests and checks

```bash
npm test -w server          # Jest + in-memory MongoDB, no real database needed
npm run lint
npm run format:check
npm run build -w client
```

The first test run downloads a `mongod` binary, which can take a minute.

## API

All routes are under `/api`. Everything except `/health` and `/auth/login` needs `Authorization: Bearer <token>`; `POST /alerts` also accepts `X-API-Key`. Errors look like `{ "error": { "code", "message", "details" } }`.

| Method | Path                         | Purpose                                                          |
| ------ | ---------------------------- | ---------------------------------------------------------------- |
| GET    | `/health`                    | Liveness check (public)                                          |
| POST   | `/auth/login`                | `{ email, password }` → `{ token, user }` (public); 401 if wrong |
| GET    | `/auth/me`                   | The signed-in user                                               |
| POST   | `/alerts`                    | Ingest an alert: 201 new incident, 200 grouped into existing     |
| GET    | `/incidents`                 | List with `status`, `severity`, `service`, `page`, `limit`       |
| GET    | `/incidents/:id`             | Detail with timeline and populated users                         |
| POST   | `/incidents/:id/acknowledge` | 409 unless `triggered`; actor is the signed-in user              |
| POST   | `/incidents/:id/resolve`     | 409 unless `acknowledged`; actor is the signed-in user           |
| POST   | `/incidents/:id/notes`       | `{ text }`; allowed in any status                                |
| GET    | `/users`, POST `/users`      | List (paginated) and create users (`{ name, email, password }`)  |
| GET    | `/rotation`, PUT `/rotation` | Read (with `onCallNow`) and upsert the single rotation           |
| GET    | `/dashboard?days=7`          | Severity counts, MTTA, MTTR, noisiest services (1–90 days)       |

## Authentication

People sign in with email and password and get a JWT (8 hours, payload `{ sub: userId }`); the client sends it as `Authorization: Bearer <token>`. After `npm run seed -w server`, every demo user (`asha@example.com`, `ben@example.com`, `chen@example.com`, `dana@example.com`) has the password `incidentdesk-demo`. Passwords are hashed with Node's built-in `crypto.scrypt` and a random salt, and the hash is never returned by the API. Wrong email and wrong password return the same 401 `INVALID_CREDENTIALS`.

Monitoring tools can't log in, so `POST /api/alerts` also accepts the shared key from `ALERTS_API_KEY` in an `X-API-Key` header:

```bash
curl -X POST http://localhost:4000/api/alerts \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $ALERTS_API_KEY" \
  -d '{"service":"payments","title":"High latency","severity":"high"}'
```

Acknowledge, resolve and notes record the signed-in user as the actor; there is no `actorId` in request bodies.

**Why `localStorage` and a Bearer header instead of an httpOnly cookie?** It is simpler: no CSRF protection, cookie settings or same-site rules to get right, and it works the same when the API and the client are on different domains. The trade-off is that any cross-site scripting (XSS) bug could read the token, whereas an httpOnly cookie is invisible to scripts. For a small internal tool with no user-generated HTML this is acceptable; for something more exposed, prefer the cookie.

## Screenshots

Incident list, with a grouped alert (count 3), an acknowledged and a resolved incident:

![Incident list](docs/screenshots/01-incident-list.png)

Incident detail: acknowledged, with two notes in the timeline:

![Incident detail](docs/screenshots/02-incident-detail.png)

On-call page and rotation editor:

![On-call](docs/screenshots/03-on-call.png)

Dashboard:

![Dashboard](docs/screenshots/04-dashboard.png)

## Known limitations

- The escalation worker runs inside the server process. It pauses if the host sleeps, stops when the server stops, and catches up one step per tick. Conditional updates keep it safe if two instances run.
- There is no rate limiting on login, so passwords could be guessed by repeated attempts.
- The token is stored in `localStorage` (readable by scripts if an XSS bug existed) and cannot be revoked before its 8 hours are up; there are no roles, password reset or refresh tokens.
- The incident `service` filter is an exact match, and the list UI only exposes status and severity filters.
- Pagination uses skip/limit, which is fine at this size but slows down on very deep pages. The users dropdowns load at most 100 users.
- Open-by-severity on the dashboard is the live count, not limited to the chosen window; MTTA/MTTR and noisiest services only cover incidents created in the window.
- The dashboard aggregation scans the collection; add an index on `createdAt` if data grows large.
- Repeat alerts only update `alertCount` and `lastSeenAt`; they are deliberately not in the timeline.
- The UI has no automated tests; server behaviour is covered by Jest.

## Deployment

Nothing is deployed from this repo; this is the plan.

1. **Database:** create a free MongoDB Atlas cluster, a database user, and allow the API host's IP. Copy the connection string.
2. **API (Render or similar):** create a Web Service from this repo. Build command `npm ci`, start command `npm start -w server`. Set `MONGODB_URI` (Atlas string), `CLIENT_ORIGIN` (your frontend URL, no trailing slash), `JWT_SECRET` (a long random string, for example `openssl rand -hex 32`), `ALERTS_API_KEY` and optionally `ESCALATION_CHECK_SECONDS`. `PORT` is provided by the host. Use a single instance so only one escalation worker runs. The optional Docker issue (#14) adds Dockerfiles for hosts that build from one.
3. **Client (Vercel or Netlify):** root directory `client`, build command `npm run build`, output directory `dist`. Set `VITE_API_URL` to the API's public URL (for example `https://incidentdesk-api.onrender.com`) before building, because Vite bakes it in at build time. Add an SPA rewrite of all paths to `/index.html` so deep links such as `/incidents/:id` work.

| Variable         | Where it goes                      |
| ---------------- | ---------------------------------- |
| `MONGODB_URI`    | API host                           |
| `CLIENT_ORIGIN`  | API host                           |
| `JWT_SECRET`     | API host                           |
| `ALERTS_API_KEY` | API host                           |
| `PORT`           | API host (usually set by the host) |
| `VITE_API_URL`   | Client host, at build time         |

## AI-assisted development

Planned with Claude in chat; built one GitHub issue at a time by Claude Code, with every PR gated on green CI before merge. Details of who did what, and issues found after the build, are in [docs/AI_DEVELOPMENT.md](docs/AI_DEVELOPMENT.md).

## Code0 activity log

I could not use Code0's agents on this codebase before the deadline because sign-in did not complete. The install and sign-in steps, and what I planned to use it for, are logged in [docs/AI_DEVELOPMENT.md](docs/AI_DEVELOPMENT.md#code0-codezero-activity-log).
