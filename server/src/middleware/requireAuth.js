import { getUserFromToken } from '../services/auth.service.js';
import { AppError } from '../utils/AppError.js';

export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
  }
  req.user = await getUserFromToken(token);
  next();
}
