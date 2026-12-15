// itemImageRoutes.js - mounted at /api/v1/items  (upload images to a report)
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { uploadImages } from '../middleware/upload.js';
import { validateObjectId } from '../utils/objectId.js';
import { loadOwnedItem, uploadItemImages } from '../controllers/imageController.js';

const router = Router();

// Order matters: login -> valid id -> is it MY report? -> read the files -> save them
router.post('/:id/images', requireAuth, validateObjectId('id'), loadOwnedItem, uploadImages, uploadItemImages);

export default router;
