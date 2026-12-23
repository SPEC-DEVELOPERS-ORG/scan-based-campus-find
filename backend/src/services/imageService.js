// imageService.js - adding images to a report and reading them back.
import ItemReport from '../models/ItemReport.js';
import ItemPrivateDetail from '../models/ItemPrivateDetail.js';
import { validationError, notFound, conflict } from '../utils/ApiError.js';
import { detectImageType } from '../utils/imageType.js';
import { MAX_IMAGES_PER_REPORT } from '../middleware/upload.js';
import * as storage from './storageService.js';

// Adds the uploaded files to the report. Nothing is saved unless ALL files are valid.
export async function addImages(item, files) {
  if (!files || files.length === 0) {
    throw validationError('Validation failed', [{ field: 'images', message: 'Choose at least one image' }]);
  }
  if (item.status !== 'OPEN') throw conflict('This report can no longer be edited');
  if (item.images.length + files.length > MAX_IMAGES_PER_REPORT) {
    throw validationError('Validation failed', [
      { field: 'images', message: `A report can have at most ${MAX_IMAGES_PER_REPORT} images` },
    ]);
  }

  // 1. Check the REAL type of every file first.
  const checked = files.map((file) => ({ file, type: detectImageType(file.buffer) }));
  const bad = checked.filter((entry) => !entry.type);
  if (bad.length > 0) {
    throw validationError(
      'Validation failed',
      bad.map(({ file }) => ({ field: 'images', message: `"${file.originalname}" is not a JPEG, PNG or WebP image` }))
    );
  }

  // 2. Save the files, then the database record. If the database fails, remove the files again.
  const savedKeys = [];
  try {
    for (const { file, type } of checked) {
      const key = await storage.save(file.buffer, type.ext);
      savedKeys.push(key);
      item.images.push({ key, storageProvider: storage.currentProvider(), contentType: type.contentType, size: file.size, visibility: 'PUBLIC' });
    }
    await item.save();
  } catch (err) {
    await Promise.all(savedKeys.map((key) => storage.remove(key, storage.currentProvider())));
    throw err;
  }

  await item.populate('location', 'name');
  const detail = await ItemPrivateDetail.findOne({ itemReport: item._id });
  return { item, detail };
}

// Finds an image the viewer may see, or throws 404.
export async function findViewableImage(key, viewer) {
  if (!storage.isValidKey(key)) throw notFound('Image not found');
  const item = await ItemReport.findOne({ 'images.key': key });
  if (!item) throw notFound('Image not found');

  const image = item.images.find((entry) => entry.key === key);
  const isOwner = Boolean(viewer) && String(item.reporter) === String(viewer._id);
  const isAdmin = viewer?.role === 'ADMIN';

  const publicImage = item.isPubliclyListed && image.visibility === 'PUBLIC';
  if (!publicImage && !isOwner && !isAdmin) throw notFound('Image not found');
  if (!(await storage.exists(key, image.storageProvider))) throw notFound('Image not found');

  return { image, isPublic: publicImage };
}
