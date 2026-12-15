// adminUserController.js - administrators suspend or re-activate accounts.
import User, { toSafeUser } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound, conflict } from '../utils/ApiError.js';
import { logAdminAction } from '../services/auditService.js';

export const updateUserStatus = asyncHandler(async (req, res) => {
  const { accountStatus } = req.valid.body;
  const targetId = req.params.id;

  // An admin must not lock themselves out.
  if (String(req.user._id) === targetId) {
    throw conflict('You cannot change the status of your own account');
  }

  const target = await User.findById(targetId);
  if (!target) throw notFound('User not found');

  const previousStatus = target.accountStatus;
  target.accountStatus = accountStatus;
  await target.save();

  await logAdminAction({
    adminId: req.user._id,
    action: 'USER_STATUS_CHANGED',
    targetType: 'User',
    targetId,
    meta: { from: previousStatus, to: accountStatus },
  });

  res.status(200).json({ data: toSafeUser(target) });
});
