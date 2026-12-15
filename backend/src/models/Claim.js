// Claim.js - a student's request to get a found item back.
import mongoose from 'mongoose';

export const CLAIM_STATUSES = ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'WITHDRAWN', 'RETURNED', 'EXPIRED'];
// A claim in one of these statuses is still "alive". One user may have only ONE alive claim per item.
export const ACTIVE_CLAIM_STATUSES = ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED'];

export const isActiveClaimStatus = (status) => ACTIVE_CLAIM_STATUSES.includes(status);

// Use this whenever the status changes, so "isActive" always matches the status.
export const statusFields = (status) => ({ status, isActive: isActiveClaimStatus(status) });

const answerSchema = new mongoose.Schema(
  {
    questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
    answerText: { type: String, required: true, trim: true, minlength: 1, maxlength: 500 },
  },
  { _id: false }
);

const claimSchema = new mongoose.Schema(
  {
    itemReport: { type: mongoose.Schema.Types.ObjectId, ref: 'ItemReport', required: true, index: true },
    claimant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: CLAIM_STATUSES, default: 'SUBMITTED' },
    isActive: { type: Boolean, default: true }, // kept equal to isActiveClaimStatus(status)
    answers: { type: [answerSchema], default: [] },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewNote: { type: String, trim: true, maxlength: 500 },
    submittedAt: { type: Date, default: Date.now },
    decidedAt: { type: Date },
  },
  { timestamps: true }
);

// The database itself refuses a second alive claim by the same user on the same item.
claimSchema.index({ itemReport: 1, claimant: 1 }, { unique: true, partialFilterExpression: { isActive: true } });
claimSchema.index({ status: 1, submittedAt: -1 });

export default mongoose.model('Claim', claimSchema);
