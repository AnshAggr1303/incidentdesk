import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireAuthOrApiKey } from '../middleware/requireAuthOrApiKey.js';
import { authRoutes } from './auth.routes.js';
import { userRoutes } from './user.routes.js';
import { alertRoutes } from './alert.routes.js';
import { dashboardRoutes } from './dashboard.routes.js';
import { incidentRoutes } from './incident.routes.js';
import { rotationRoutes } from './rotation.routes.js';

export const apiRoutes = Router();

// Public: health and login. Alerts accept a token or an API key.
apiRoutes.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});
apiRoutes.use('/auth', authRoutes);
apiRoutes.use('/alerts', requireAuthOrApiKey, alertRoutes);

// Everything mounted below this line needs a valid token.
apiRoutes.use(requireAuth);
apiRoutes.use('/users', userRoutes);
apiRoutes.use('/rotation', rotationRoutes);
apiRoutes.use('/incidents', incidentRoutes);
apiRoutes.use('/dashboard', dashboardRoutes);
