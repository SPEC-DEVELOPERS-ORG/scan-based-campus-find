import mongoose from 'mongoose';

const lifecycleGuardSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  token: { type: String },
  leaseUntil: { type: Date },
}, { versionKey: false });

export default mongoose.models.LifecycleGuard || mongoose.model('LifecycleGuard', lifecycleGuardSchema);
