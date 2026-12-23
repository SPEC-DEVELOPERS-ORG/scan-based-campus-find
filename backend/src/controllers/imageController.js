// imageController.js - upload images to a report, and show an image.
import { asyncHandler } from '../utils/asyncHandler.js';
import { toItemResponse } from '../services/itemSerializer.js';
import { getOwnedItem } from '../services/itemQueryService.js';
import { addImages, findViewableImage } from '../services/imageService.js';
import * as storage from '../services/storageService.js';
import { Readable } from 'node:stream';

// Runs BEFORE the upload is read: stops strangers early (404 or 403).
export const loadOwnedItem = asyncHandler(async (req, res, next) => {
  req.item = await getOwnedItem(req.params.id, req.user);
  next();
});

export const uploadItemImages = asyncHandler(async (req, res) => {
  const { item, detail } = await addImages(req.item, req.files);
  res.status(201).json({ data: toItemResponse(item, { viewer: req.user, detail }) });
});

export const showImage = asyncHandler(async (req, res, next) => {
  const { image, isPublic } = await findViewableImage(req.params.key, req.user);

  res.set('Content-Type', image.contentType);
  res.set('Cache-Control', isPublic ? 'public, max-age=3600' : 'private, no-store');
  const file = await storage.stream(req.params.key);
  if (file instanceof Readable) {
    file.on('error', next);
    file.pipe(res);
  } else {
    Readable.fromWeb(file).on('error', next).pipe(res);
  }
});
