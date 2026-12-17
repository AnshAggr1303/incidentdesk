import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import {
  actionBody,
  incidentIdParams,
  listIncidentsQuery,
  noteBody,
} from '../validation/incident.js';
import * as controller from '../controllers/incident.controller.js';

export const incidentRoutes = Router();

incidentRoutes.get('/', validate({ query: listIncidentsQuery }), controller.listIncidents);
incidentRoutes.get('/:id', validate({ params: incidentIdParams }), controller.getIncident);

incidentRoutes.post(
  '/:id/acknowledge',
  validate({ params: incidentIdParams, body: actionBody }),
  controller.acknowledgeIncident,
);
incidentRoutes.post(
  '/:id/resolve',
  validate({ params: incidentIdParams, body: actionBody }),
  controller.resolveIncident,
);
incidentRoutes.post(
  '/:id/notes',
  validate({ params: incidentIdParams, body: noteBody }),
  controller.addNote,
);
