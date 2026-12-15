// locationController.js - campus locations (public list + admin management).
import CampusLocation, { toLocationResponse } from '../models/CampusLocation.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { conflict, notFound } from '../utils/ApiError.js';
import { logAdminAction } from '../services/auditService.js';

const byName = { name: 1 };
const collation = { locale: 'en', strength: 2 };

// GET /locations (public): only active locations, sorted by name.
export const listLocations = asyncHandler(async (req, res) => {
  const locations = await CampusLocation.find({ isActive: true }).sort(byName).collation(collation);
  res.status(200).json({ data: locations.map(toLocationResponse) });
});

// GET /admin/locations: ALL locations, including inactive ones (so admins can re-activate them).
export const listAllLocations = asyncHandler(async (req, res) => {
  const locations = await CampusLocation.find().sort(byName).collation(collation);
  res.status(200).json({ data: locations.map(toLocationResponse) });
});

export const createLocation = asyncHandler(async (req, res) => {
  let location;
  try {
    location = await CampusLocation.create(req.valid.body);
  } catch (err) {
    if (err.code === 11000) throw conflict('A location with this name already exists');
    throw err;
  }
  await logAdminAction({
    adminId: req.user._id,
    action: 'LOCATION_CREATED',
    targetType: 'CampusLocation',
    targetId: location._id,
    meta: { name: location.name },
  });
  res.status(201).json({ data: toLocationResponse(location) });
});

export const updateLocation = asyncHandler(async (req, res) => {
  const location = await CampusLocation.findById(req.params.id);
  if (!location) throw notFound('Location not found');

  const changes = req.valid.body;
  Object.assign(location, changes);
  try {
    await location.save();
  } catch (err) {
    if (err.code === 11000) throw conflict('A location with this name already exists');
    throw err;
  }
  await logAdminAction({
    adminId: req.user._id,
    action: 'LOCATION_UPDATED',
    targetType: 'CampusLocation',
    targetId: location._id,
    meta: { changes },
  });
  res.status(200).json({ data: toLocationResponse(location) });
});
