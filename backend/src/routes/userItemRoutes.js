// userItemRoutes.js - mounted at /api/v1/users (the signed-in user's own reports)
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { pageQuerySchema } from '../validators/itemValidators.js';
import { getMyItems } from '../controllers/itemReadController.js';

const router = Router();

router.get('/me/items', requireAuth, validate(pageQuerySchema, 'query'), getMyItems);

export default router;
