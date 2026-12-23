import User from '../../../models/User.js';
import Claim from '../../../models/Claim.js';
import ItemReport from '../../../models/ItemReport.js';
import { skipFor, metaFor } from '../../../utils/pagination.js';

const ACTIVE = ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED'];
export const mongoAdminUserRepository = {
  listUsers: async (filter, query) => {
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skipFor(query)).limit(query.limit),
      User.countDocuments(filter),
    ]);
    return { users, meta: metaFor(query, total) };
  },
  countActiveAdmins: () => User.countDocuments({ role: 'ADMIN', accountStatus: 'ACTIVE' }),
  findUserById: (id, select = '') => User.findById(id).select(select),
  saveUser: (user) => user.save(),
  findItemIdsByReporter: async (userId) => (await ItemReport.find({ reporter: userId }).select('_id')).map((item) => item._id),
  hasUnresolvedApprovedClaim: (userId, itemIds) => Claim.exists({ status: 'APPROVED', $or: [{ claimant: userId }, ...(itemIds.length ? [{ itemReport: { $in: itemIds } }] : [])] }),
  findWithdrawnClaims: (userId) => Claim.find({ claimant: userId, status: 'WITHDRAWN' }).select('itemReport'),
  findActiveClaims: (userId) => Claim.find({ claimant: userId, status: { $in: ACTIVE } }).select('_id itemReport'),
  hasActiveClaimsForItem: (itemId) => Claim.exists({ itemReport: itemId, status: { $in: ACTIVE } }),
  reopenItemIfPending: (itemId) => ItemReport.updateOne({ _id: itemId, status: 'CLAIM_PENDING' }, { status: 'OPEN' }),
  unsetMfaFields: (id) => User.updateOne({ _id: id }, { $unset: {
    mfaEnabled: 1, mfaLastAcceptedTimeStep: 1, mfaSecretEncrypted: 1,
    mfaPendingSecretEncrypted: 1, mfaPendingExpiresAt: 1, mfaRecoveryCodeHashes: 1,
  } }),
};
