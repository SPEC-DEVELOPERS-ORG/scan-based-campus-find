// alertRoutes.js - mounted at /api/v1/alerts
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { validateObjectId } from '../utils/objectId.js';
import { createAlertSchema } from '../validators/alertValidators.js';
import { create, list, remove } from '../controllers/alertController.js';

const router = Router();

router.post('/', requireAuth, validate(createAlertSchema), create);
router.get('/', requireAuth, list);
router.delete('/:id', requireAuth, validateObjectId('id'), remove);

export default router;
