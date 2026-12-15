// adminItemRoutes.js - mounted at /api/v1/admin (the admin check is added in routes/index.js)
import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { pageQuerySchema } from '../validators/itemValidators.js';
import { listUnlistedItems } from '../controllers/adminItemController.js';

const router = Router();

router.get('/items/unlisted', validate(pageQuerySchema, 'query'), listUnlistedItems);

export default router;
