import { useApi } from './useApi.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const SEVERITIES = ['critical', 'high', 'medium', 'low'];

function resolvedWithin(incidents, days) {
  const since = Date.now() - days * DAY_MS;
  return incidents.filter((i) => new Date(i.resolvedAt) >= since).length;
}

// The four cards on the incident list, built from endpoints that already exist.
export function useSummary() {
  const dashboard = useApi('/api/dashboard?days=7');
  const triggered = useApi('/api/incidents?status=triggered&limit=1');
  const resolved = useApi('/api/incidents?status=resolved&limit=100');

  const open = dashboard.data?.openBySeverity;

  const reload = () => {
    dashboard.reload();
    triggered.reload();
    resolved.reload();
  };

  return {
    open: open ? SEVERITIES.reduce((sum, s) => sum + open[s], 0) : null,
    critical: open ? open.critical : null,
    unacknowledged: triggered.data ? triggered.data.total : null,
    resolved: resolved.data ? resolvedWithin(resolved.data.data, 7) : null,
    reload,
  };
}
