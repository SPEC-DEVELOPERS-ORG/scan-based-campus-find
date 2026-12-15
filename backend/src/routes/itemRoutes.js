// itemRoutes.js - mounted at /api/v1/items (create)
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createItemSchema } from '../validators/itemValidators.js';
import { createItemReport } from '../controllers/itemController.js';

const router = Router();

router.post('/', requireAuth, validate(createItemSchema), createItemReport);

export default router;
