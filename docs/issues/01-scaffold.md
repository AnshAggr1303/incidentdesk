# chore: scaffold monorepo, tooling and a green CI

## Goal
An empty but runnable project, so every later PR has lint, format, tests and a build to pass.

## Scope
- Root `package.json` with npm workspaces `server`, `client` and scripts `dev`, `lint`, `format`, `format:check`; `package-lock.json` committed.
- ESLint flat config (`eslint.config.js`) for Node and React; Prettier config.
- `server/`: Express 5 app split into `src/app.js` (no listen) and `src/server.js`; `src/config/env.js` validates env with zod; `src/db.js`; `GET /api/health` returns `{ status: "ok" }`.
- `server.js` handles SIGTERM/SIGINT: close the HTTP server and the Mongo connection.
- `server/.env.example` with `PORT`, `MONGODB_URI`, `CLIENT_ORIGIN`, `ESCALATION_MINUTES`, `ESCALATION_CHECK_SECONDS`; CORS origin from `CLIENT_ORIGIN`.
- Jest in ESM mode with `mongodb-memory-server` set up in `server/tests/setup.js`; one Supertest test for `/api/health`.
- `client/`: Vite + React app that renders "IncidentDesk" and builds; reads `VITE_API_URL` (dev proxy `/api` → server).
- `docs/ARCHITECTURE.md` stub with a Mermaid diagram of client → API → MongoDB.

## Acceptance criteria
- [ ] `npm install && npm run lint && npm run format:check && npm test -w server && npm run build -w client` all pass from a clean clone.
- [ ] `docker compose up -d && npm run dev` serves the client, and `curl localhost:<PORT>/api/health` returns 200 `{ "status": "ok" }`.
- [ ] Missing `MONGODB_URI` makes the server exit at startup with a clear message.
- [ ] CI is green on the PR.

## Out of scope
Error handling, models, any feature.
