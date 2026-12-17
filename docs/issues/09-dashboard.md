# feat(dashboard): open incidents by severity, MTTA, MTTR, noisiest services

## Scope
- `GET /api/dashboard?days=7` (1–90) → `{ openBySeverity: { critical, high, medium, low }, mttaMinutes, mttrMinutes, noisiestServices: [{ service, alertCount, incidentCount }] }`.
- One `Incident.aggregate` with `$facet`. MTTA over incidents with `acknowledgedAt`, MTTR over incidents with `resolvedAt`, both created in the window; null when no data. Top 5 noisy services by total `alertCount`.

## Acceptance criteria
- [ ] Tests with fixed timestamps check exact numbers, zeros for missing severities, nulls with no data, and the window boundary.
- [ ] PR walks through each `$facet` stage.
