// locationController.js - campus locations (public list + admin management).
import { toLocationResponse } from '../models/CampusLocation.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { catalogUseCases } from '../infrastructure/composition/catalog.js';

// GET /locations (public): only active locations, sorted by name.
export const listLocations = asyncHandler(async (req, res) => {
  const locations = await catalogUseCases.listLocations();
  res.status(200).json({ data: locations.map(toLocationResponse) });
});

// GET /admin/locations: ALL locations, including inactive ones (so admins can re-activate them).
export const listAllLocations = asyncHandler(async (req, res) => {
  const locations = await catalogUseCases.listAllLocations();
  res.status(200).json({ data: locations.map(toLocationResponse) });
});

export const createLocation = asyncHandler(async (req, res) => {
  const location = await catalogUseCases.createLocation(req.user, req.valid.body);
  res.status(201).json({ data: toLocationResponse(location) });
});

export const updateLocation = asyncHandler(async (req, res) => {
  const location = await catalogUseCases.updateLocation(req.user, req.params.id, req.valid.body);
  res.status(200).json({ data: toLocationResponse(location) });
});
