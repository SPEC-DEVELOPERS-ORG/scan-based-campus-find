// ItemReport.js - a lost or found item report (the part everyone can see).
// Private details live in ItemPrivateDetail so a public query can never return them.
import mongoose from 'mongoose';

export const REPORT_TYPES = ['LOST', 'FOUND'];
export const CATEGORIES = ['ELECTRONICS', 'WALLET_BAG', 'KEYS', 'CLOTHING', 'BOOKS', 'ID_DOCUMENT', 'OTHER'];
// Found items use OPEN -> CLAIM_PENDING -> APPROVED -> RETURNED (or EXPIRED -> DISPOSED).
// Lost items use OPEN and CLOSED.
export const ITEM_STATUSES = ['OPEN', 'CLAIM_PENDING', 'APPROVED', 'RETURNED', 'EXPIRED', 'DISPOSED', 'CLOSED'];
// Statuses that are shown in public lists.
export const PUBLIC_STATUSES = ['OPEN', 'CLAIM_PENDING'];

const imageSchema = new mongoose.Schema({
  key: { type: String, required: true }, // file name in storage, e.g. "3f2c....jpg"
  storageProvider: { type: String, enum: ['local', 'cloudinary'], default: 'local' },
  contentType: { type: String, required: true },
  size: { type: Number, required: true },
  visibility: { type: String, enum: ['PUBLIC', 'RESTRICTED'], default: 'PUBLIC' },
});

const itemSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reportType: { type: String, enum: REPORT_TYPES, required: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    category: { type: String, enum: CATEGORIES, required: true },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    location: { type: mongoose.Schema.Types.ObjectId, ref: 'CampusLocation', required: true },
    eventDate: { type: Date, required: true },
    status: { type: String, enum: ITEM_STATUSES, default: 'OPEN' },
    isPubliclyListed: { type: Boolean, default: true },
    identifierHint: { type: String, trim: true, maxlength: 4 }, // last characters only, never a full ID number
    images: { type: [imageSchema], default: [] },
  },
  { timestamps: true }
);

itemSchema.index({ category: 1 });
itemSchema.index({ status: 1 });
itemSchema.index({ eventDate: 1 });
itemSchema.index({ location: 1 });
itemSchema.index({ isPubliclyListed: 1, status: 1, createdAt: -1 });
itemSchema.index({ 'images.key': 1 });
itemSchema.index({ title: 'text', description: 'text' }); // powers the search box

export default mongoose.model('ItemReport', itemSchema);
