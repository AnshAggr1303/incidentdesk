import * as incidentService from '../services/incident.service.js';
import * as lifecycleService from '../services/lifecycle.service.js';

export async function listIncidents(req, res) {
  res.json(await incidentService.listIncidents(req.validated.query));
}

export async function getIncident(req, res) {
  res.json(await incidentService.getIncident(req.validated.params.id));
}

export async function acknowledgeIncident(req, res) {
  const { id } = req.validated.params;
  res.json(await lifecycleService.acknowledgeIncident(id, req.user._id));
}

export async function resolveIncident(req, res) {
  const { id } = req.validated.params;
  res.json(await lifecycleService.resolveIncident(id, req.user._id));
}

export async function addNote(req, res) {
  const { id } = req.validated.params;
  const { text } = req.validated.body;
  res.status(201).json(await lifecycleService.addNote(id, req.user._id, text));
}
