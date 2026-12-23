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
  if (!(await verifyTotp(secret, req.valid.body.code))) throw badRequest('Authenticator code is invalid');

  const { codes, hashes } = createRecoveryCodes();
  user.mfaSecretEncrypted = user.mfaPendingSecretEncrypted;
  user.mfaPendingSecretEncrypted = undefined;
  user.mfaPendingExpiresAt = undefined;
  user.mfaRecoveryCodeHashes = hashes;
  user.mfaEnabled = true;
  await user.save();

  logSecurityEvent('auth.mfa.enabled', req, { userId: String(user._id) });
  res.status(200).json({ data: { mfaEnabled: true, recoveryCodes: codes } });
});

export const disableMfa = asyncHandler(async (req, res) => {
  const user = await User.findById(userId(req)).select('+passwordHash +mfaSecretEncrypted +mfaRecoveryCodeHashes');
  if (!user) throw notFound('User not found');
  if (!user.mfaEnabled) throw conflict('MFA is not enabled');
  if (!(await bcrypt.compare(req.valid.body.password, user.passwordHash))) throw unauthenticated('Invalid password');
  if (!(await verifyTotp(decryptSecret(user.mfaSecretEncrypted), req.valid.body.code))) {
    throw forbidden('Authenticator code is invalid');
  }

  user.mfaEnabled = false;
  user.mfaSecretEncrypted = undefined;
  user.mfaRecoveryCodeHashes = [];
  await user.save();
  logSecurityEvent('auth.mfa.disabled', req, { userId: String(user._id) });
  res.status(200).json({ data: { mfaEnabled: false } });
});

export const regenerateRecoveryCodes = asyncHandler(async (req, res) => {
  const user = await User.findById(userId(req)).select('+passwordHash +mfaSecretEncrypted +mfaRecoveryCodeHashes');
  if (!user) throw notFound('User not found');
  if (!user.mfaEnabled) throw conflict('Enable MFA before generating recovery codes');
  if (!(await bcrypt.compare(req.valid.body.password, user.passwordHash))) throw unauthenticated('Invalid password');
  if (!(await verifyTotp(decryptSecret(user.mfaSecretEncrypted), req.valid.body.code))) {
    throw forbidden('Authenticator code is invalid');
  }

  const { codes, hashes } = createRecoveryCodes();
  user.mfaRecoveryCodeHashes = hashes;
  await user.save();
  logSecurityEvent('auth.mfa.recovery_codes_regenerated', req, { userId: String(user._id) });
  res.status(200).json({ data: { recoveryCodes: codes } });
});
