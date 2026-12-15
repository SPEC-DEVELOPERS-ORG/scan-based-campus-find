// itemVerificationRoutes.js - mounted at /api/v1/items
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validateObjectId } from '../utils/objectId.js';
import { getVerificationQuestions } from '../controllers/verificationController.js';

const router = Router();

router.get('/:id/verification-questions', requireAuth, validateObjectId('id'), getVerificationQuestions);

export default router;
