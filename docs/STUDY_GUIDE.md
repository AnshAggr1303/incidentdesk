# Study guide

For each area: the concepts, the files to read (in the order a request hits them), and likely interview questions with short answers.

## 1. Project setup and config

**Concepts:** npm workspaces, app/server split, fail-fast config, graceful shutdown.
**Read:** `package.json`, `server/src/app.js`, `server/src/server.js`, `server/src/config/env.js`, `server/tests/setup.js`.

1. Why split `app.js` and `server.js`? — Tests import the app with Supertest without opening a port.
2. Why validate env with zod at startup? — A bad config crashes immediately with a clear message instead of failing on the first request.
3. What does the shutdown handler do and why? — Closes the HTTP server and Mongo (and stops the worker) on SIGTERM/SIGINT so nothing is dropped or left dangling.
4. Why do tests use mongodb-memory-server? — Real Mongo behaviour (indexes, aggregation) with no setup or shared state.
5. Why is config read only in `config/env.js`? — One validated, frozen object; no scattered `process.env` reads.

## 2. Errors and validation

**Concepts:** central error handler, `AppError`, zod validation middleware, Express 5 async errors.
**Read:** `utils/AppError.js`, `middleware/validate.js`, `notFound.js`, `errorHandler.js`, `validation/common.js`, `tests/errors.test.js`.

1. Why no try/catch in controllers? — Express 5 forwards rejected async handlers to the error handler.
2. How does an invalid ObjectId become a 400? — The `objectId` zod schema rejects it before Mongoose can throw a CastError (a 500).
3. What happens on an unknown error? — Logged to stderr; the client gets a generic 500 with no stack or Mongo message.
4. How is a duplicate key handled? — E11000 maps to 409 `CONFLICT`.
5. Why are parsed values on `req.validated`? — Express 5's `req.query` is read-only.

## 3. Users, rotation and on-call

**Concepts:** computed state, upsert, pure functions.
**Read:** `models/User.js`, `models/Rotation.js`, `services/oncall.service.js`, `services/rotation.service.js`, `tests/oncall.service.test.js`.

1. Why compute who is on call instead of storing it? — It can't go stale and is trivial to test with a fixed `now`.
2. What is the formula? — `members[floor((now - startsAt) / shift) % members.length]`; null before `startsAt` or with no members.
3. How does `getNextMember` behave at the end of the list? — It wraps to the first member.
4. Why a single rotation document with `PUT`? — The app has one rotation; upsert avoids create-vs-update logic.
5. How are duplicate emails prevented? — Lowercased on save plus a unique index; the duplicate becomes a 409.

## 4. Alert ingestion and grouping

**Concepts:** partial unique index, atomic conditional update, race handling.
**Read:** `models/Incident.js`, `validation/alert.js`, `services/alert.service.js`, `tests/alerts.test.js`, `tests/alert-grouping.test.js`.

1. What does the partial unique index do? — Only one document per `dedupKey` where `isOpen: true`; resolved incidents don't block new ones.
2. What race does it prevent? — Two simultaneous first alerts both creating an open incident; the loser gets E11000 and groups instead.
3. Why `findOneAndUpdate` first instead of find-then-update? — It's atomic; no lost increments.
4. Why don't repeat alerts add timeline entries? — A noisy alert would grow the document without limit.
5. Why embed the timeline? — It's always read with its incident and never queried alone.

## 5. Lifecycle and notes

**Concepts:** state machine, compare-and-set, action endpoints.
**Read:** `services/lifecycle.service.js`, `controllers/incident.controller.js`, `routes/incident.routes.js`, `tests/lifecycle.test.js`.

1. How is a double-click safe? — The update filters on the current status, so the second request matches nothing and returns 409.
2. Why POST sub-routes rather than PATCH status? — Actions have side effects (timestamps, timeline, `isOpen`), so they are explicit verbs.
3. How do you tell 404 from 409 after a failed update? — Read the incident: missing → 404, otherwise 409 naming its status.
4. Why is `isOpen` set in the same update as `status`? — They can never disagree, which keeps the partial index correct.
5. Can you add a note to a resolved incident? — Yes; notes are allowed in any status.

## 6. Escalation

**Concepts:** background worker, injected clock, idempotent updates.
**Read:** `services/escalation.service.js`, `jobs/escalationWorker.js`, `server.js`, `tests/escalation.test.js`.

1. How do you avoid escalating an incident that was just acknowledged? — The update filters on `status: 'triggered'` and the old `assignedAt`.
2. Why does `escalateOverdue` take `now`? — Tests control time with no sleeping.
3. What happens with a single-person rotation? — The assignee stays the same, but the level still increments and the event is logged.
4. What are the limits of an in-process worker? — It pauses if the host sleeps and stops with the server; a scheduler or queue is the production step.
5. What if a tick throws? — It's logged and the next tick retries; the process stays alive.

## 7. Dashboard

**Concepts:** aggregation pipeline, `$facet`, null versus zero.
**Read:** `services/dashboard.service.js`, `validation/dashboard.js`, `tests/dashboard.test.js`.

1. Why `$facet`? — Several summaries over the same data in one round trip.
2. What do `$match` and `$group` do here? — `$match` filters by window or state; `$group` collapses documents into per-severity, per-service or average rows.
3. Why is MTTA null with no data? — 0 would claim instant response; null means "no data".
4. Why does open-by-severity ignore the window? — "Open" means open now.
5. How is the window boundary tested? — `getDashboard(days, now)` takes a fixed `now`.

## 8. React client

**Concepts:** custom hook for fetching, stale-response guard, derived UI, server as source of truth.
**Read:** `client/src/api/client.js`, `hooks/useApi.js`, `components/StateView.jsx`, `pages/IncidentList.jsx`, `pages/IncidentDetail.jsx`, `pages/OnCall.jsx`, `pages/Dashboard.jsx`.

1. Why a `useApi` hook? — One place for loading/error/data so every page behaves the same.
2. Why the `ignore` flag in the effect? — A slow older response can't overwrite a newer one.
3. Why reload after an action instead of editing local state? — The server is authoritative, and reload also picks up changes by others or the worker.
4. How does the UI know to show a not-found page? — The fetch wrapper attaches `status` to the error, and a 404 is rendered specially.
5. How does the dev setup avoid CORS? — Vite proxies `/api` to the server so the browser sees one origin.
