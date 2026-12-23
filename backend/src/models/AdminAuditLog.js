// AdminAuditLog.js - a record of what an administrator did. Append-only.
import mongoose from 'mongoose';

const auditSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    actorType: { type: String, enum: ['ADMIN', 'SYSTEM'], default: 'ADMIN' },
    action: { type: String, required: true, index: true }, // e.g. "USER_STATUS_CHANGED"
    targetType: { type: String, required: true }, // e.g. "User", "Claim"
    targetId: { type: String, required: true },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

auditSchema.index({ createdAt: -1 });

export default mongoose.model('AdminAuditLog', auditSchema);
