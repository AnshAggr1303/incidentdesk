import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { incidentIdParams, listIncidentsQuery, noteBody } from '../validation/incident.js';
import * as controller from '../controllers/incident.controller.js';

export const incidentRoutes = Router();

incidentRoutes.get('/', validate({ query: listIncidentsQuery }), controller.listIncidents);
incidentRoutes.get('/:id', validate({ params: incidentIdParams }), controller.getIncident);

incidentRoutes.post(
  '/:id/acknowledge',
  validate({ params: incidentIdParams }),
  controller.acknowledgeIncident,
);
incidentRoutes.post(
  '/:id/resolve',
  validate({ params: incidentIdParams }),
  controller.resolveIncident,
);
incidentRoutes.post(
  '/:id/notes',
  validate({ params: incidentIdParams, body: noteBody }),
  controller.addNote,
);
