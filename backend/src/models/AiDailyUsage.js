import mongoose from 'mongoose';

const aiDailyUsageSchema = new mongoose.Schema({
  _id: { type: String }, // UTC YYYY-MM-DD
  count: { type: Number, default: 0, min: 0 },
}, { versionKey: false });

export default mongoose.model('AiDailyUsage', aiDailyUsageSchema);
