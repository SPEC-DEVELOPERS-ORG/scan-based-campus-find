// alertController.js - the signed-in student's saved alerts.
import { asyncHandler } from '../utils/asyncHandler.js';
import { toAlertResponse } from '../models/SavedAlert.js';
import { alertUseCases } from '../infrastructure/composition/alerts.js';

export const create = asyncHandler(async (req, res) => {
  const alert = await alertUseCases.createAlert(req.user, req.valid.body);
  res.status(201).json({ data: toAlertResponse(alert) });
});

export const list = asyncHandler(async (req, res) => {
  const alerts = await alertUseCases.listAlerts(req.user);
  res.status(200).json({ data: alerts.map(toAlertResponse) });
});

export const remove = asyncHandler(async (req, res) => {
  await alertUseCases.deleteAlert(req.user, req.params.id);
  res.status(204).end();
});
