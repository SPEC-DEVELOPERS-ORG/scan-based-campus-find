// userClaimRoutes.js - mounted at /api/v1/users  (the signed-in user's own claims)
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { pageQuerySchema } from '../validators/itemValidators.js';
import { getMyClaims } from '../controllers/claimController.js';

const router = Router();

router.get('/me/claims', requireAuth, validate(pageQuerySchema, 'query'), getMyClaims);

export default router;
