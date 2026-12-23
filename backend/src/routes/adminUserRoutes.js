// adminUserRoutes.js - mounted at /api/v1/admin (the admin check is added in routes/index.js)
import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { validateObjectId } from '../utils/objectId.js';
import { updateUserStatusSchema, adminCreateUserSchema, adminUsersQuerySchema, deleteUserSchema } from '../validators/adminValidators.js';
import { listUsers, createUser, reissueInvite, resetUserMfa, updateUserStatus, deleteUser } from '../controllers/adminUserController.js';

const router = Router();

router.get('/users', validate(adminUsersQuerySchema, 'query'), listUsers);
router.post('/users', validate(adminCreateUserSchema), createUser);
router.post('/users/:id/reissue-invite', validateObjectId('id'), reissueInvite);
router.post('/users/:id/reset-mfa', validateObjectId('id'), resetUserMfa);
router.patch('/users/:id/status', validateObjectId('id'), validate(updateUserStatusSchema), updateUserStatus);
router.delete('/users/:id', validateObjectId('id'), validate(deleteUserSchema), deleteUser);

export default router;
