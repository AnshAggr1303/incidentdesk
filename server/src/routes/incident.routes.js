import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { incidentIdParams, listIncidentsQuery } from '../validation/incident.js';
import * as controller from '../controllers/incident.controller.js';

export const incidentRoutes = Router();

incidentRoutes.get('/', validate({ query: listIncidentsQuery }), controller.listIncidents);
incidentRoutes.get('/:id', validate({ params: incidentIdParams }), controller.getIncident);
