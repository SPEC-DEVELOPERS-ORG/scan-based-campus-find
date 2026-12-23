import { randomUUID } from 'node:crypto';
import LifecycleGuard from '../models/LifecycleGuard.js';

// A single database-backed lease serializes account deletion, suspension and claim approval
// across backend instances. The lease lets another instance recover after a process crash.
export async function withLifecycleGuard(action) {
  const token = randomUUID();
  let acquired = false;
  while (!acquired) {
    const now = new Date();
    try {
      const lock = await LifecycleGuard.findOneAndUpdate(
        { _id: 'account-lifecycle', $or: [{ leaseUntil: { $lte: now } }, { leaseUntil: { $exists: false } }] },
        { $set: { token, leaseUntil: new Date(now.getTime() + 120_000) } },
        { upsert: true, new: true }
      );
      acquired = lock?.token === token;
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
    if (!acquired) await new Promise((resolve) => setTimeout(resolve, 50));
  }
  const heartbeat = setInterval(() => {
    LifecycleGuard.updateOne({ _id: 'account-lifecycle', token }, { $set: { leaseUntil: new Date(Date.now() + 120_000) } }).catch(() => {});
  }, 30_000);
  heartbeat.unref?.();
  try { return await action(); }
  finally {
    clearInterval(heartbeat);
    await LifecycleGuard.deleteOne({ _id: 'account-lifecycle', token });
  }
}
