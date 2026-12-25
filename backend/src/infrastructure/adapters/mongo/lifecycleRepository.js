import LifecycleGuard from '../../../models/LifecycleGuard.js';
export const mongoLifecycleRepository = {
  acquire: (token, now) => LifecycleGuard.findOneAndUpdate(
    { _id: 'account-lifecycle', $or: [{ leaseUntil: { $lte: now } }, { leaseUntil: { $exists: false } }] },
    { $set: { token, leaseUntil: new Date(now.getTime() + 120_000) } },
    { upsert: true, new: true }
  ),
  heartbeat: (token) => LifecycleGuard.updateOne({ _id: 'account-lifecycle', token }, { $set: { leaseUntil: new Date(Date.now() + 120_000) } }),
  release: (token) => LifecycleGuard.deleteOne({ _id: 'account-lifecycle', token }),
};
