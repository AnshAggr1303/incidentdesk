import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { putRotationBody } from '../validation/rotation.js';
import * as controller from '../controllers/rotation.controller.js';

export const rotationRoutes = Router();

rotationRoutes.get('/', controller.getRotation);
rotationRoutes.put('/', validate({ body: putRotationBody }), controller.putRotation);
