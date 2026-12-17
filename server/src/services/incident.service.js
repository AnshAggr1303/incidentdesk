import { Incident } from '../models/Incident.js';
import { AppError } from '../utils/AppError.js';

export async function listIncidents({ page, limit, ...filters }) {
  // Only filters the caller actually sent end up in the query.
  const query = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined));
  const [data, total] = await Promise.all([
    Incident.find(query)
      .select('-timeline')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('assignee', 'name email')
      .lean(),
    Incident.countDocuments(query),
  ]);
  return { data, page, limit, total };
}

export async function getIncident(id) {
  const incident = await Incident.findById(id)
    .populate('assignee', 'name email')
    .populate('timeline.actor', 'name email')
    .populate('timeline.to', 'name email')
    .lean();
  if (!incident) throw new AppError(404, 'NOT_FOUND', 'Incident not found');
  return incident;
}
