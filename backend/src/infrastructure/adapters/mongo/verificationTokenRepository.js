import User from '../../../models/User.js';
export const mongoVerificationTokenRepository = {
  findCandidate: (hash) => User.findOne({ verificationTokenHash: hash }).select('+verificationTokenHash +verificationTokenExpiresAt +verificationPurpose'),
  consume: (id, hash, purpose, now, extraSelect) => User.findOneAndUpdate(
    { _id: id, verificationTokenHash: hash, verificationPurpose: purpose, verificationTokenExpiresAt: { $gt: now } },
    { $unset: { verificationTokenHash: 1, verificationTokenExpiresAt: 1, verificationPurpose: 1 } },
    { returnDocument: 'before' }
  ).select(`+verificationTokenHash +verificationTokenExpiresAt +verificationPurpose ${extraSelect}`),
};
