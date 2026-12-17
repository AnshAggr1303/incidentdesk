import * as alertService from '../services/alert.service.js';

export async function createAlert(req, res) {
  const result = await alertService.ingestAlert(req.validated.body);
  res.status(201).json(result);
}
