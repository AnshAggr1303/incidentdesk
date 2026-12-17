import { Router } from 'express';
import { userRoutes } from './user.routes.js';
import { alertRoutes } from './alert.routes.js';
import { dashboardRoutes } from './dashboard.routes.js';
import { incidentRoutes } from './incident.routes.js';
import { rotationRoutes } from './rotation.routes.js';

export const apiRoutes = Router();

apiRoutes.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});
apiRoutes.use('/users', userRoutes);
apiRoutes.use('/rotation', rotationRoutes);
apiRoutes.use('/alerts', alertRoutes);
apiRoutes.use('/incidents', incidentRoutes);
apiRoutes.use('/dashboard', dashboardRoutes);
