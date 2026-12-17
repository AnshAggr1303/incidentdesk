# chore(optional): Dockerfiles and full-stack docker compose

## Only do this if the user explicitly asks; otherwise skip it and leave the issue open.

## Scope
- `server/Dockerfile` (multi-stage, non-root user, `npm ci --omit=dev`, `HEALTHCHECK` on `/api/health`).
- `client/Dockerfile` (Vite build → nginx serving static files and proxying `/api` to the server).
- `docker-compose.yml` adds `server` and `client` services next to `mongo`.

## Acceptance criteria
- [ ] `docker compose up --build` serves the full app on one port.
- [ ] README explains why the Mongo host is `mongo` inside compose but `localhost` outside.
