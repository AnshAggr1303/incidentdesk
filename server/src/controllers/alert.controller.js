import * as alertService from '../services/alert.service.js';

export async function createAlert(req, res) {
  const result = await alertService.ingestAlert(req.validated.body);
  res.status(result.created ? 201 : 200).json(result);
}
