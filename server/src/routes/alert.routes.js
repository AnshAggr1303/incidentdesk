import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { createAlertBody } from '../validation/alert.js';
import * as controller from '../controllers/alert.controller.js';

export const alertRoutes = Router();

alertRoutes.post('/', validate({ body: createAlertBody }), controller.createAlert);
