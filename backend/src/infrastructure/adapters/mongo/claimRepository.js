import Claim, { ACTIVE_CLAIM_STATUSES } from '../../../models/Claim.js';
import ItemReport, { PUBLIC_STATUSES } from '../../../models/ItemReport.js';
import ItemPrivateDetail from '../../../models/ItemPrivateDetail.js';
import { skipFor, metaFor } from '../../../utils/pagination.js';

const statusFields = (status) => ({ status, isActive: ACTIVE_CLAIM_STATUSES.includes(status) });

export const mongoClaimRepository = {
  findItemById: (id) => ItemReport.findById(id),
  findPrivateDetailByItemId: (id) => ItemPrivateDetail.findOne({ itemReport: id }),
  findClaimById: (id) => Claim.findById(id),
  findActiveClaim: (itemId, userId) => Claim.exists({ itemReport: itemId, claimant: userId, isActive: true }),
  createClaim: (data) => Claim.create(data),
  deleteClaim: (id) => Claim.deleteOne({ _id: id }),
  updateItemStatusIfPublic: (id, status) => ItemReport.updateOne(
    { _id: id, status: { $in: PUBLIC_STATUSES } }, { status }
  ),
  findClaimWithRelations: (id) => Claim.findById(id)
    .populate('itemReport')
    .populate('claimant', 'universityEmail displayName')
    .populate('reviewedBy', 'universityEmail displayName'),
  findClaimsForUser: async (userId, query) => {
    const filter = { claimant: userId };
    const [claims, total] = await Promise.all([
      Claim.find(filter).sort({ submittedAt: -1 }).skip(skipFor(query)).limit(query.limit)
        .populate('itemReport', 'title category status reportType'),
      Claim.countDocuments(filter),
    ]);
    return { claims, meta: metaFor(query, total) };
  },
  findClaimsForAdmin: async (query) => {
    const filter = {};
    if (query.status) filter.status = query.status;
    const [claims, total] = await Promise.all([
      Claim.find(filter).sort({ submittedAt: -1 }).skip(skipFor(query)).limit(query.limit)
        .populate('itemReport', 'title category status reportType')
        .populate('claimant', 'universityEmail displayName'),
      Claim.countDocuments(filter),
    ]);
    return { claims, meta: metaFor(query, total) };
  },
  saveClaim: (claim) => claim.save(),
  hasWaitingClaims: (itemId) => Claim.exists({ itemReport: itemId, status: { $in: ACTIVE_CLAIM_STATUSES } }),
  reopenItemIfWaiting: (itemId) => ItemReport.updateOne({ _id: itemId, status: 'CLAIM_PENDING' }, { status: 'OPEN' }),
  approveItem: (itemId) => ItemReport.updateOne({ _id: itemId }, { status: 'APPROVED' }),
  rejectCompetingClaims: (claimId, itemId, adminId, now) => Claim.updateMany(
    { itemReport: itemId, _id: { $ne: claimId }, status: { $in: ['SUBMITTED', 'UNDER_REVIEW'] } },
    { ...statusFields('REJECTED'), reviewedBy: adminId, reviewNote: 'Another claim was approved', decidedAt: now }
  ),
  returnItem: (itemId) => ItemReport.updateOne({ _id: itemId }, { status: 'RETURNED' }),
};
