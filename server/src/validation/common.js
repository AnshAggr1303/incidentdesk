import { z } from 'zod';

// Checked here so a bad id is a 400, not a Mongoose CastError (500).
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Must be a 24-character hex id');
