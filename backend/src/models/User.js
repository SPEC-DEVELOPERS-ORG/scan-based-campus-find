// User.js - a student or administrator account.
import mongoose from 'mongoose';

export const ROLES = ['STUDENT', 'ADMIN'];
export const ACCOUNT_STATUSES = ['PENDING', 'ACTIVE', 'SUSPENDED'];

const userSchema = new mongoose.Schema(
  {
    universityEmail: { type: String, required: true, unique: true, lowercase: true, trim: true },
    displayName: { type: String, trim: true, maxlength: 50 },
    // select: false = the hash is NOT loaded unless you ask: .select('+passwordHash')
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'STUDENT' },
    // Stays ACTIVE for now. Email verification will be added later (still an open team decision).
    accountStatus: { type: String, enum: ACCOUNT_STATUSES, default: 'ACTIVE' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// The only shape of a user that may be sent to a browser.
export function toSafeUser(user) {
  return {
    id: String(user._id),
    universityEmail: user.universityEmail,
    displayName: user.displayName ?? null,
    role: user.role,
    accountStatus: user.accountStatus,
    createdAt: user.createdAt,
  };
}

// A tiny version of a user, for lists (claimant, reporter).
export function toUserSummary(user) {
  if (!user) return null;
  return {
    id: String(user._id),
    universityEmail: user.universityEmail,
    displayName: user.displayName ?? null,
  };
}

export default mongoose.model('User', userSchema);
