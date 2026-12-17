import { z } from 'zod';
import { pagination } from './common.js';

export const createUserBody = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email(),
  password: z.string().min(8).max(200),
});

export const listUsersQuery = pagination;
