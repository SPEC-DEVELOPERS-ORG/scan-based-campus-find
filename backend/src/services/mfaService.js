import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { generateSecret, generateURI, verify } from 'otplib';
import config from '../config/env.js';
import User from '../models/User.js';

const encryptionKey = () => createHash('sha256').update(config.mfaEncryptionKey).digest();

export const createTotpSecret = () => generateSecret();

export const createTotpUri = (email, secret) =>
  generateURI({ issuer: 'CampusFind', label: email, secret });

export async function verifyTotp(secret, code, afterTimeStep) {
  if (!/^\d{6}$/.test(String(code || ''))) return null;
  const result = await verify({ secret, token: String(code), epochTolerance: 30, ...(Number.isFinite(afterTimeStep) ? { afterTimeStep } : {}) });
  return result.valid ? result.timeStep : null;
}

export async function consumeTotp(user, secret, code) {
  const timeStep = await verifyTotp(secret, code, user.mfaLastAcceptedTimeStep);
  if (timeStep === null) return false;
  const updated = await User.updateOne(
    { _id: user._id, mfaEnabled: true, $or: [{ mfaLastAcceptedTimeStep: { $lt: timeStep } }, { mfaLastAcceptedTimeStep: { $exists: false } }] },
    { $set: { mfaLastAcceptedTimeStep: timeStep } }
  );
  return updated.modifiedCount === 1;
}

export function encryptSecret(secret) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString('base64url')).join('.');
}

export function decryptSecret(value) {
  const [ivText, tagText, ciphertextText] = String(value || '').split('.');
  if (!ivText || !tagText || !ciphertextText) throw new Error('Invalid encrypted MFA secret');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(ivText, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagText, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextText, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
}

export function createRecoveryCodes(count = 10) {
  const codes = Array.from({ length: count }, () => randomBytes(10).toString('hex').toUpperCase());
  return { codes, hashes: codes.map(hashRecoveryCode) };
}

export function hashRecoveryCode(code) {
  const normalized = String(code || '').replace(/[\s-]/g, '').toUpperCase();
  return createHmac('sha256', encryptionKey()).update(normalized).digest('hex');
}

export function recoveryHashMatches(candidate, stored) {
  const left = Buffer.from(hashRecoveryCode(candidate), 'hex');
  const right = Buffer.from(String(stored || ''), 'hex');
  return left.length === right.length && left.length > 0 && timingSafeEqual(left, right);
}
