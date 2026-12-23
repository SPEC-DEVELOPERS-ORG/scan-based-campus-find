import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import User from '../models/User.js';

export const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
export const createRawVerificationToken = () => randomBytes(32).toString('base64url');
export const hashVerificationToken = (token) => createHash('sha256').update(String(token)).digest('hex');
export const tokenHashesEqual = (candidate, stored) => {
  const left = Buffer.from(hashVerificationToken(candidate), 'hex');
  const right = Buffer.from(String(stored || ''), 'hex');
  return left.length === right.length && left.length === 32 && timingSafeEqual(left, right);
};

export function setVerificationToken(user, purpose, now = new Date()) {
  const token = createRawVerificationToken();
  user.verificationTokenHash = hashVerificationToken(token);
  user.verificationTokenExpiresAt = new Date(now.getTime() + TOKEN_TTL_MS);
  user.verificationPurpose = purpose;
  return token;
}

export async function consumeVerificationToken(token, purpose, extraSelect = '') {
  const now = new Date();
  const hash = hashVerificationToken(token);
  const candidate = await User.findOne({ verificationTokenHash: hash })
    .select('+verificationTokenHash +verificationTokenExpiresAt +verificationPurpose');
  if (!candidate || !tokenHashesEqual(token, candidate.verificationTokenHash)
    || candidate.verificationPurpose !== purpose || !candidate.verificationTokenExpiresAt
    || candidate.verificationTokenExpiresAt <= now) return null;
  const consumed = await User.findOneAndUpdate(
    { _id: candidate._id, verificationTokenHash: hash, verificationPurpose: purpose, verificationTokenExpiresAt: { $gt: now } },
    { $unset: { verificationTokenHash: 1, verificationTokenExpiresAt: 1, verificationPurpose: 1 } },
    { returnDocument: 'before' }
  ).select(`+verificationTokenHash +verificationTokenExpiresAt +verificationPurpose ${extraSelect}`);
  if (consumed) {
    consumed.verificationTokenHash = undefined;
    consumed.verificationTokenExpiresAt = undefined;
    consumed.verificationPurpose = undefined;
  }
  return consumed;
}
