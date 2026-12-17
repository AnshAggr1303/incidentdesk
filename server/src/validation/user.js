import { z } from 'zod';
import { pagination } from './common.js';

export const createUserBody = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email(),
});

export const listUsersQuery = pagination;
