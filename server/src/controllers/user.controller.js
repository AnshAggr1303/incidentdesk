import * as userService from '../services/user.service.js';

export async function createUser(req, res) {
  const user = await userService.createUser(req.validated.body);
  res.status(201).json(user);
}

export async function listUsers(req, res) {
  res.json(await userService.listUsers(req.validated.query));
}
