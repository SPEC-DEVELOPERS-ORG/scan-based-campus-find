// SavedAlert.js - "email me when a matching found item is posted".
import mongoose from 'mongoose';
import { CATEGORIES } from './ItemReport.js';

const alertSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    category: { type: String, enum: [...CATEGORIES, null], default: null },
    location: { type: mongoose.Schema.Types.ObjectId, ref: 'CampusLocation', default: null },
    keywords: { type: [String], default: [] }, // stored in lower case
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export function toAlertResponse(alert) {
  const location = alert.location;
  return {
    id: String(alert._id),
    category: alert.category ?? null,
    location: location ? { id: String(location._id ?? location), name: location.name ?? null } : null,
    keywords: alert.keywords,
    isActive: alert.isActive,
    createdAt: alert.createdAt,
  };
}

export default mongoose.model('SavedAlert', alertSchema);
