// alertController.js - the signed-in student's saved alerts.
import { asyncHandler } from '../utils/asyncHandler.js';
import { toAlertResponse } from '../models/SavedAlert.js';
import { createAlert, listAlerts, deleteAlert } from '../services/alertService.js';

export const create = asyncHandler(async (req, res) => {
  const alert = await createAlert(req.user, req.valid.body);
  res.status(201).json({ data: toAlertResponse(alert) });
});

export const list = asyncHandler(async (req, res) => {
  const alerts = await listAlerts(req.user);
  res.status(200).json({ data: alerts.map(toAlertResponse) });
});

export const remove = asyncHandler(async (req, res) => {
  await deleteAlert(req.user, req.params.id);
  res.status(204).end();
});
