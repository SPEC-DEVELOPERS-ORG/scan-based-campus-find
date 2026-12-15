// imageRoutes.js - mounted at /api/v1/images  (show an image)
import { Router } from 'express';
import { optionalAuth } from '../middleware/auth.js';
import { showImage } from '../controllers/imageController.js';

const router = Router();

router.get('/:key', optionalAuth, showImage);

export default router;
