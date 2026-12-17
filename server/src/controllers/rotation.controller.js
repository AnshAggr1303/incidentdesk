import * as rotationService from '../services/rotation.service.js';

export async function getRotation(req, res) {
  res.json(await rotationService.getRotation());
}

export async function putRotation(req, res) {
  res.json(await rotationService.putRotation(req.validated.body));
}
