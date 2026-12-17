import { z } from 'zod';

export const createAlertBody = z.object({
  service: z.string().trim().min(1).max(100),
  title: z.string().trim().min(1).max(200),
  severity: z.enum(['critical', 'high', 'medium', 'low']),
  source: z.string().trim().min(1).max(100).optional(),
});
