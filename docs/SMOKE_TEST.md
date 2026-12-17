# Smoke test

Run on 2026-12-17 against the real app: MongoDB 7 from `docker compose up -d` (OrbStack), the real server (`node src/server.js`) and the Vite dev server. Database name `incidentdesk_smoke`.

## Setup

```bash
docker compose up -d
export MONGODB_URI=mongodb://localhost:27017/incidentdesk_smoke
npm run seed -w server            # "Seeded 4 users and a rotation"
cd server && PORT=4000 node src/server.js
```

## API checks

`B=localhost:4000/api`, `J='Content-Type: application/json'`, `ID` is the incident id and `U` is a seeded user id.

| #   | Command                                                                                                                                | Expected                                       | Result                                                         |
| --- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------- |
| 1   | `curl $B/health`                                                                                                                       | 200 `{status:"ok"}`                            | 200 pass                                                       |
| 2   | `curl -XPOST $B/alerts -H "$J" -d '{"service":"payments","title":"High latency","severity":"high"}'`                                   | 201, `created: true`, assigned to on-call      | 201 pass, `alertCount: 1`, assignee = Asha (on call)           |
| 3   | same alert again                                                                                                                       | 200, `created: false`, count 2, same incident  | 200 pass, `alertCount: 2`, same `_id`                          |
| 4   | `curl "$B/incidents?status=triggered&severity=high"`                                                                                   | list with the incident, assignee populated     | 200 pass                                                       |
| 5   | `curl $B/incidents/$ID`                                                                                                                | full incident with populated assignee          | 200 pass                                                       |
| 6   | `curl -XPOST $B/incidents/$ID/acknowledge -H "$J" -d '{"actorId":"'$U'"}'`                                                             | 200, `acknowledged`                            | 200 pass                                                       |
| 7   | `.../resolve` same body                                                                                                                | 200, `resolved`, `isOpen: false`               | 200 pass                                                       |
| 8   | `.../resolve` again                                                                                                                    | 409 `INVALID_TRANSITION`                       | 409 pass, "Cannot resolve an incident that is resolved"        |
| 9   | `curl -XPOST $B/incidents/$ID/notes -H "$J" -d '{"actorId":"'$U'","text":"RCA written"}'`                                              | 201                                            | 201 pass (note on a resolved incident)                         |
| 10  | `curl $B/incidents/abc`                                                                                                                | 400 `VALIDATION_ERROR`                         | 400 pass                                                       |
| 11  | `curl $B/incidents/507f1f77bcf86cd799439011`                                                                                           | 404 `NOT_FOUND`                                | 404 pass                                                       |
| 12  | `curl $B/rotation`                                                                                                                     | 200 with members and `onCallNow`               | 200 pass                                                       |
| 13  | `curl -XPUT $B/rotation -H "$J" -d '{"members":[…reversed…],"shiftHours":8,"startsAt":"2026-01-01T00:00:00Z","escalationMinutes":15}'` | 200, new order                                 | 200 pass, member order reversed                                |
| 14  | `curl "$B/dashboard?days=7"`                                                                                                           | 200 with counts, MTTA, MTTR, noisiest services | 200 pass: MTTA/MTTR 0.06 min, `payments` 2 alerts / 1 incident |

Extra spot checks: an alert with no `severity` → 400 with field details; malformed JSON body → 400 `VALIDATION_ERROR`; SIGTERM makes the server exit cleanly.

## Client

- `npm run build -w client` → built (196 kB JS).
- `npx vite --port 5173` boots; `GET /` → 200 with `<title>IncidentDesk`; `/src/main.jsx` → 200; `/incidents/x` → 200 (SPA fallback); `GET /api/health` through the Vite proxy → 200 `{status:"ok"}`.

## Not covered

The pages were not clicked through in a browser, so rendering and the loading/error/empty states are still unchecked. The escalation worker was running but its first overdue window (15 min) was not waited out; escalation is covered by `tests/escalation.test.js`.

## Result

No bugs found, so no bug issues were opened. All processes were stopped afterwards (server, Vite, and `docker compose stop`).
