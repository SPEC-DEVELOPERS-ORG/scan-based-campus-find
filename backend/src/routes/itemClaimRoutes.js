// itemClaimRoutes.js - mounted at /api/v1/items  (submit a claim for an item)
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { validateObjectId } from '../utils/objectId.js';
import { submitClaimSchema } from '../validators/claimValidators.js';
import { createClaim } from '../controllers/claimController.js';

const router = Router();

router.post('/:id/claims', requireAuth, validateObjectId('id'), validate(submitClaimSchema), createClaim);

export default router;
