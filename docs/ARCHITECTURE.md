# Architecture

```mermaid
flowchart LR
  Client[React client] -->|/api| API[Express API]
  API --> DB[(MongoDB)]
```

More detail (services, escalation worker, data model) is added as those pieces land.
