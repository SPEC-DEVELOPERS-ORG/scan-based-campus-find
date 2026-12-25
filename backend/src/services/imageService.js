import { validationError, notFound, conflict } from '../utils/ApiError.js';
import { detectImageType } from '../utils/imageType.js';
import { MAX_IMAGES_PER_REPORT } from '../domain/items/imagePolicy.js';

export function createImageUseCases({ repository, storage }) {
  async function addImages(item, files) {
    if (!files || files.length === 0) throw validationError('Validation failed', [{ field: 'images', message: 'Choose at least one image' }]);
    if (item.status !== 'OPEN') throw conflict('This report can no longer be edited');
    if (item.images.length + files.length > MAX_IMAGES_PER_REPORT) {
      throw validationError('Validation failed', [{ field: 'images', message: `A report can have at most ${MAX_IMAGES_PER_REPORT} images` }]);
    }
    const checked = files.map((file) => ({ file, type: detectImageType(file.buffer) }));
    const bad = checked.filter((entry) => !entry.type);
    if (bad.length > 0) throw validationError('Validation failed', bad.map(({ file }) => ({ field: 'images', message: `"${file.originalname}" is not a JPEG, PNG or WebP image` })));
    const savedKeys = [];
    try {
      for (const { file, type } of checked) {
        const key = await storage.save(file.buffer, type.ext);
        savedKeys.push(key);
        item.images.push({ key, storageProvider: storage.currentProvider(), contentType: type.contentType, size: file.size, visibility: 'PUBLIC' });
      }
      await repository.saveItem(item);
    } catch (error) {
      await Promise.all(savedKeys.map((key) => storage.remove(key, storage.currentProvider())));
      throw error;
    }
    await repository.populateLocation(item);
    const detail = await repository.findPrivateDetail(item._id);
    return { item, detail };
  }

  async function findViewableImage(key, viewer) {
    if (!storage.isValidKey(key)) throw notFound('Image not found');
    const item = await repository.findItemByImageKey(key);
    if (!item) throw notFound('Image not found');
    const image = item.images.find((entry) => entry.key === key);
    const isOwner = Boolean(viewer) && String(item.reporter) === String(viewer._id);
    const isAdmin = viewer?.role === 'ADMIN';
    const publicImage = item.isPubliclyListed && image.visibility === 'PUBLIC';
    if (!publicImage && !isOwner && !isAdmin) throw notFound('Image not found');
    if (!(await storage.exists(key, image.storageProvider))) throw notFound('Image not found');
    return { image, isPublic: publicImage };
  }
  return Object.freeze({ addImages, findViewableImage });
}
