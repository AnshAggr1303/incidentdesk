import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { loginBody } from '../validation/auth.js';
import * as controller from '../controllers/auth.controller.js';

export const authRoutes = Router();

authRoutes.post('/login', validate({ body: loginBody }), controller.login);
authRoutes.get('/me', requireAuth, controller.me);
