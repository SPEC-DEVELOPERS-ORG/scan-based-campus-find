// imageController.js - upload images to a report, and show an image.
import { asyncHandler } from '../utils/asyncHandler.js';
import { toItemResponse } from '../services/itemSerializer.js';
import { itemQueryUseCases } from '../infrastructure/composition/items.js';
import { imageUseCases } from '../infrastructure/composition/items.js';
import * as storage from '../services/storageService.js';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

// Runs BEFORE the upload is read: stops strangers early (404 or 403).
export const loadOwnedItem = asyncHandler(async (req, res, next) => {
  req.item = await itemQueryUseCases.getOwnedItem(req.params.id, req.user);
  next();
});

export const uploadItemImages = asyncHandler(async (req, res) => {
  const { item, detail } = await imageUseCases.addImages(req.item, req.files);
  res.status(201).json({ data: toItemResponse(item, { viewer: req.user, detail }) });
});

export const showImage = asyncHandler(async (req, res, next) => {
  const { image, isPublic } = await imageUseCases.findViewableImage(req.params.key, req.user);

  res.set('Content-Type', image.contentType);
  res.set('Cache-Control', isPublic ? 'public, max-age=3600' : 'private, no-store');
  const file = await storage.stream(req.params.key, image.storageProvider);
  const stream = file instanceof Readable ? file : Readable.fromWeb(file);
  try { await pipeline(stream, res); } catch (error) { if (!res.destroyed) next(error); }
});
