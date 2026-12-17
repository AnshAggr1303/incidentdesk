import * as authService from '../services/auth.service.js';

export async function login(req, res) {
  const { email, password } = req.validated.body;
  res.json(await authService.login(email, password));
}

export function me(req, res) {
  const { _id, name, email } = req.user;
  res.json({ _id, name, email });
}
