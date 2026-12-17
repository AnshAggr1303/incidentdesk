import { z } from 'zod';
import { objectId, pagination } from './common.js';

export const listIncidentsQuery = pagination.extend({
  status: z.enum(['triggered', 'acknowledged', 'resolved']).optional(),
  severity: z.enum(['critical', 'high', 'medium', 'low']).optional(),
  service: z.string().trim().min(1).optional(),
});

export const incidentIdParams = z.object({ id: objectId });

export const actionBody = z.object({ actorId: objectId });

export const noteBody = z.object({
  actorId: objectId,
  text: z.string().trim().min(1).max(2000),
});
