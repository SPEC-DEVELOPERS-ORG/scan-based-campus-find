// adminClaimRoutes.js - mounted at /api/v1/admin (the admin check is added in routes/index.js)
import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { validateObjectId } from '../utils/objectId.js';
import { reviewClaimSchema, adminClaimsQuerySchema } from '../validators/claimValidators.js';
import { listClaims, getClaim, review, markReturned } from '../controllers/adminClaimController.js';

const router = Router();

router.get('/claims', validate(adminClaimsQuerySchema, 'query'), listClaims);
router.get('/claims/:id', validateObjectId('id'), getClaim);
router.patch('/claims/:id', validateObjectId('id'), validate(reviewClaimSchema), review);
router.post('/claims/:id/mark-returned', validateObjectId('id'), markReturned);

export default router;
