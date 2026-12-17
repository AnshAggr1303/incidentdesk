import * as dashboardService from '../services/dashboard.service.js';

export async function getDashboard(req, res) {
  res.json(await dashboardService.getDashboard(req.validated.query.days));
}
