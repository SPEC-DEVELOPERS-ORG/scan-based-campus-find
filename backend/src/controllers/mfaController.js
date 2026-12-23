import bcrypt from 'bcrypt';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { badRequest, conflict, forbidden, notFound, unauthenticated } from '../utils/ApiError.js';
import {
  createRecoveryCodes,
  createTotpSecret,
  createTotpUri,
  decryptSecret,
  encryptSecret,
  verifyTotp,
  consumeTotp,
  recoveryHashMatches,
} from '../services/mfaService.js';
import { logSecurityEvent } from '../services/securityLogService.js';

const userId = (req) => req.user._id;

export const startMfaSetup = asyncHandler(async (req, res) => {
  const user = await User.findById(userId(req)).select('+mfaPendingSecretEncrypted +mfaPendingExpiresAt');
  if (!user) throw notFound('User not found');
  if (user.mfaEnabled) throw conflict('MFA is already enabled');

  const secret = createTotpSecret();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  user.mfaPendingSecretEncrypted = encryptSecret(secret);
  user.mfaPendingExpiresAt = expiresAt;
  await user.save();

  logSecurityEvent('auth.mfa.setup_started', req, { userId: String(user._id) });
  res.status(200).json({
    data: {
      secret,
      otpauthUrl: createTotpUri(user.universityEmail, secret),
      expiresAt,
    },
  });
});

export const enableMfa = asyncHandler(async (req, res) => {
  const user = await User.findById(userId(req)).select('+mfaPendingSecretEncrypted +mfaPendingExpiresAt');
  if (!user) throw notFound('User not found');
  if (user.mfaEnabled) throw conflict('MFA is already enabled');
  if (!user.mfaPendingSecretEncrypted || !user.mfaPendingExpiresAt) {
    throw badRequest('Start MFA setup before confirming it');
  }
  if (user.mfaPendingExpiresAt.getTime() < Date.now()) {
    user.mfaPendingSecretEncrypted = undefined;
    user.mfaPendingExpiresAt = undefined;
    await user.save();
    throw badRequest('MFA setup expired. Start again');
  }

  const secret = decryptSecret(user.mfaPendingSecretEncrypted);
  const timeStep = await verifyTotp(secret, req.valid.body.code);
  if (timeStep === null) throw badRequest('Authenticator code is invalid');

  const { codes, hashes } = createRecoveryCodes();
  user.mfaSecretEncrypted = user.mfaPendingSecretEncrypted;
  user.mfaPendingSecretEncrypted = undefined;
  user.mfaPendingExpiresAt = undefined;
  user.mfaRecoveryCodeHashes = hashes;
  user.mfaEnabled = true;
  user.mfaLastAcceptedTimeStep = timeStep;
  await user.save();

  logSecurityEvent('auth.mfa.enabled', req, { userId: String(user._id) });
  res.status(200).json({ data: { mfaEnabled: true, recoveryCodes: codes } });
});

export const disableMfa = asyncHandler(async (req, res) => {
  const user = await User.findById(userId(req)).select('+passwordHash +mfaSecretEncrypted +mfaRecoveryCodeHashes +mfaLastAcceptedTimeStep');
  if (!user) throw notFound('User not found');
  if (!user.mfaEnabled) throw conflict('MFA is not enabled');
  if (!(await bcrypt.compare(req.valid.body.password, user.passwordHash))) throw unauthenticated('Invalid password');
  await verifyManagementFactor(user, req.valid.body);

  user.mfaEnabled = false;
  user.mfaSecretEncrypted = undefined;
  user.mfaRecoveryCodeHashes = [];
  user.mfaLastAcceptedTimeStep = undefined;
  await user.save();
  logSecurityEvent('auth.mfa.disabled', req, { userId: String(user._id) });
  res.status(200).json({ data: { mfaEnabled: false } });
});

export const regenerateRecoveryCodes = asyncHandler(async (req, res) => {
  const user = await User.findById(userId(req)).select('+passwordHash +mfaSecretEncrypted +mfaRecoveryCodeHashes +mfaLastAcceptedTimeStep');
  if (!user) throw notFound('User not found');
  if (!user.mfaEnabled) throw conflict('Enable MFA before generating recovery codes');
  if (!(await bcrypt.compare(req.valid.body.password, user.passwordHash))) throw unauthenticated('Invalid password');
  await verifyManagementFactor(user, req.valid.body);

  const { codes, hashes } = createRecoveryCodes();
  user.mfaRecoveryCodeHashes = hashes;
  await user.save();
  logSecurityEvent('auth.mfa.recovery_codes_regenerated', req, { userId: String(user._id) });
  res.status(200).json({ data: { recoveryCodes: codes } });
});

async function verifyManagementFactor(user, { code, recoveryCode }) {
  if (recoveryCode) {
    const hash = user.mfaRecoveryCodeHashes.find((candidate) => recoveryHashMatches(recoveryCode, candidate));
    if (!hash) throw forbidden('Recovery code is invalid');
    const consumed = await User.updateOne({ _id: user._id, mfaRecoveryCodeHashes: hash }, { $pull: { mfaRecoveryCodeHashes: hash } });
    if (consumed.modifiedCount !== 1) throw forbidden('Recovery code is invalid');
    return;
  }
  if (!(await consumeTotp(user, decryptSecret(user.mfaSecretEncrypted), code))) {
    throw forbidden('Authenticator code is invalid or has already been used');
  }
}
