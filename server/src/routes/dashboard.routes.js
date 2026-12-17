import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { dashboardQuery } from '../validation/dashboard.js';
import * as controller from '../controllers/dashboard.controller.js';

export const dashboardRoutes = Router();

dashboardRoutes.get('/', validate({ query: dashboardQuery }), controller.getDashboard);
