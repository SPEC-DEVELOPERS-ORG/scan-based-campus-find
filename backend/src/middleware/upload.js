// upload.js - reads up to 3 image files (form field "images", max 5 MB each) into memory.
// The files are checked later (real type) and only then saved.
import multer from 'multer';
import { MAX_IMAGES_PER_REPORT } from '../domain/items/imagePolicy.js';
import { validationError } from '../utils/ApiError.js';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export { MAX_IMAGES_PER_REPORT } from '../domain/items/imagePolicy.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: MAX_IMAGES_PER_REPORT },
}).array('images', MAX_IMAGES_PER_REPORT);

export function uploadImages(req, res, next) {
  upload(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      const messages = {
        LIMIT_FILE_SIZE: 'Each image must be 5 MB or smaller',
        LIMIT_FILE_COUNT: `You can upload at most ${MAX_IMAGES_PER_REPORT} images`,
        LIMIT_UNEXPECTED_FILE: `Send at most ${MAX_IMAGES_PER_REPORT} files in the form field "images"`,
      };
      return next(validationError('Validation failed', [{ field: 'images', message: messages[err.code] || err.message }]));
    }
    return next(err);
  });
}
