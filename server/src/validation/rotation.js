import { z } from 'zod';
import { objectId } from './common.js';

export const putRotationBody = z.object({
  members: z.array(objectId).min(1),
  shiftHours: z.number().positive(),
  startsAt: z.coerce.date(),
  escalationMinutes: z.number().positive().default(15),
});
