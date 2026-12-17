import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { createUserBody, listUsersQuery } from '../validation/user.js';
import * as controller from '../controllers/user.controller.js';

export const userRoutes = Router();

userRoutes.post('/', validate({ body: createUserBody }), controller.createUser);
userRoutes.get('/', validate({ query: listUsersQuery }), controller.listUsers);
