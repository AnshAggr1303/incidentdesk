# feat(client): app shell, API client, incident list and Simulate alert

## Scope
- React Router with pages Incidents, On-call, Dashboard (placeholders for the last two) and a nav bar.
- `api/client.js` (fetch wrapper, base `VITE_API_URL`, throws with the server's error message) and `hooks/useApi.js` (`{ data, error, loading, reload }`).
- `StateView` component for loading / error (with retry) / empty.
- Incident list: table with severity + status badges, service, title, alert count, assignee, last seen; filters for status and severity; pagination; row links to detail.
- "Simulate alert" button posting a random alert from a small fixture list, then reloading the list; disabled while sending.

## Acceptance criteria
- [ ] Loading, error and empty states all visible (describe how to trigger each in the PR).
- [ ] Simulating the same alert twice bumps the count instead of adding a row.
- [ ] `npm run build -w client` passes; no console errors.
