import { createHash, timingSafeEqual } from 'node:crypto';
import { config } from '../config/env.js';
import { requireAuth } from './requireAuth.js';

// Hashing first gives both sides the same length, which timingSafeEqual requires.
const digest = (value) => createHash('sha256').update(value).digest();

// Monitoring tools send X-API-Key; people use a Bearer token. Either is enough.
export async function requireAuthOrApiKey(req, res, next) {
  const key = req.get('x-api-key');
  if (key && timingSafeEqual(digest(key), digest(config.ALERTS_API_KEY))) return next();
  return requireAuth(req, res, next);
}
