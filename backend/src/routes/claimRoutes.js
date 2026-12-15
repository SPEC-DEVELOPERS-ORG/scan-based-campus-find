// claimRoutes.js - mounted at /api/v1/claims
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validateObjectId } from '../utils/objectId.js';
import { getClaim, withdraw } from '../controllers/claimController.js';

const router = Router();

router.get('/:id', requireAuth, validateObjectId('id'), getClaim);
router.post('/:id/withdraw', requireAuth, validateObjectId('id'), withdraw);

export default router;
