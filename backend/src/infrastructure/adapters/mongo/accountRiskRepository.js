import AiDailyUsage from '../../../models/AiDailyUsage.js';
import User from '../../../models/User.js';
export const mongoAccountRiskRepository = {
  incrementDailyUsage: async (day) => (await AiDailyUsage.findOneAndUpdate({ _id: day }, { $inc: { count: 1 } }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true })).count,
  decrementOverLimitUsage: (day, limit) => AiDailyUsage.updateOne({ _id: day, count: { $gt: limit } }, { $inc: { count: -1 } }),
  countRecentRegistrations: (ipHash, since) => User.countDocuments({ registrationIpHash: ipHash, createdAt: { $gte: since } }),
};
