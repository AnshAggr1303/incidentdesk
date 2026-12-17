import { Incident } from '../models/Incident.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const SEVERITIES = ['critical', 'high', 'medium', 'low'];

// Average of (end - created) in minutes, over incidents that reached `endField` in the window.
function meanMinutesFacet(since, endField) {
  return [
    { $match: { createdAt: { $gte: since }, [endField]: { $ne: null } } },
    { $group: { _id: null, avgMs: { $avg: { $subtract: [`$${endField}`, '$createdAt'] } } } },
  ];
}

function toMinutes(facetResult) {
  if (facetResult.length === 0) return null;
  return Math.round((facetResult[0].avgMs / 60000) * 100) / 100;
}

export async function getDashboard(days, now = new Date()) {
  const since = new Date(now.getTime() - days * DAY_MS);

  // One round trip: $facet runs several pipelines over the same collection scan.
  const [facets] = await Incident.aggregate([
    {
      $facet: {
        // Open means open right now, so this one ignores the window.
        openBySeverity: [
          { $match: { isOpen: true } },
          { $group: { _id: '$severity', count: { $sum: 1 } } },
        ],
        mtta: meanMinutesFacet(since, 'acknowledgedAt'),
        mttr: meanMinutesFacet(since, 'resolvedAt'),
        noisiestServices: [
          { $match: { createdAt: { $gte: since } } },
          {
            $group: {
              _id: '$service',
              alertCount: { $sum: '$alertCount' },
              incidentCount: { $sum: 1 },
            },
          },
          { $sort: { alertCount: -1, _id: 1 } }, // _id breaks ties so the order is stable
          { $limit: 5 },
        ],
      },
    },
  ]);

  const openBySeverity = Object.fromEntries(SEVERITIES.map((s) => [s, 0]));
  for (const row of facets.openBySeverity) openBySeverity[row._id] = row.count;

  return {
    openBySeverity,
    mttaMinutes: toMinutes(facets.mtta),
    mttrMinutes: toMinutes(facets.mttr),
    noisiestServices: facets.noisiestServices.map((row) => ({
      service: row._id,
      alertCount: row.alertCount,
      incidentCount: row.incidentCount,
    })),
  };
}
