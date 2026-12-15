// adminUserRoutes.js - mounted at /api/v1/admin (the admin check is added in routes/index.js)
import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { validateObjectId } from '../utils/objectId.js';
import { updateUserStatusSchema } from '../validators/adminValidators.js';
import { updateUserStatus } from '../controllers/adminUserController.js';

const router = Router();

router.patch('/users/:id/status', validateObjectId('id'), validate(updateUserStatusSchema), updateUserStatus);

export default router;
