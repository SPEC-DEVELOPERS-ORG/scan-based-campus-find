// User.js - a student or administrator account.
import mongoose from 'mongoose';

export const ROLES = ['STUDENT', 'ADMIN'];
export const ACCOUNT_STATUSES = ['PENDING', 'PENDING_VERIFICATION', 'PENDING_REVIEW', 'ACTIVE', 'SUSPENDED', 'DELETED'];

const userSchema = new mongoose.Schema(
  {
    universityEmail: { type: String, required: true, unique: true, lowercase: true, trim: true },
    displayName: { type: String, trim: true, maxlength: 50 },
    // select: false = the hash is NOT loaded unless you ask: .select('+passwordHash')
    passwordHash: { type: String, required() { return this.accountStatus !== 'DELETED'; }, select: false },
    passwordSet: { type: Boolean, default: true },
    role: { type: String, enum: ROLES, default: 'STUDENT' },
    // Verification, review, suspension and deletion are explicit lifecycle states.
    accountStatus: { type: String, enum: ACCOUNT_STATUSES, default: 'ACTIVE' },
    emailVerified: { type: Boolean, default: false },
    verifiedAt: { type: Date, default: null },
    verificationTokenHash: { type: String, select: false },
    verificationTokenExpiresAt: { type: Date, select: false },
    verificationPurpose: { type: String, enum: ['VERIFY_EMAIL', 'SET_PASSWORD'], select: false },
    registrationIpHash: { type: String, select: false, index: true },
    mfaEnabled: { type: Boolean, default: false },
    mfaLastAcceptedTimeStep: { type: Number, select: false },
    mfaSecretEncrypted: { type: String, select: false },
    mfaPendingSecretEncrypted: { type: String, select: false },
    mfaPendingExpiresAt: { type: Date, select: false },
    mfaRecoveryCodeHashes: { type: [String], default: [], select: false },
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
    emailVerified: Boolean(user.emailVerified),
    verifiedAt: user.verifiedAt ?? null,
    mfaEnabled: Boolean(user.mfaEnabled),
    passwordSet: user.passwordSet !== false,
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
