// authValidators.js - zod rules for register and login.
// Only the listed fields are accepted: anything else (like role) is thrown away.
import { z } from 'zod';
import config from '../config/env.js';

const emailField = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address'));

const passwordByteLimit = (password) => Buffer.byteLength(password, 'utf8') <= 72;

export const registerSchema = z.object({
  universityEmail: emailField.refine(
    (email) => config.allowedEmailDomains.includes(email.split('@')[1]),
    { error: `Use your university email (${config.allowedEmailDomains.join(', ')})` }
  ),
  password: z
    .string({ error: 'Password is required' })
    .min(15, 'Password must be at least 15 characters')
    .max(72, 'Password must be at most 72 characters')
    .refine(passwordByteLimit, 'Password must be at most 72 UTF-8 bytes'),
  displayName: z.string().trim().max(50, 'Display name must be at most 50 characters').optional(),
});

export const loginSchema = z.object({
  universityEmail: emailField,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required').max(72),
  mfaCode: z.string().regex(/^\d{6}$/, 'Enter the 6-digit authenticator code').optional(),
  recoveryCode: z.string().trim().min(10).max(64).optional(),
}).refine((body) => !(body.mfaCode && body.recoveryCode), {
  path: ['mfaCode'],
  error: 'Use either an authenticator code or a recovery code',
});

export const mfaEnableSchema = z.object({ code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit authenticator code') });

export const mfaDisableSchema = z.object({
  password: z.string().min(1).max(72),
  code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit authenticator code').optional(),
  recoveryCode: z.string().trim().min(10).max(64).optional(),
}).refine((body) => Boolean(body.code) !== Boolean(body.recoveryCode), {
  path: ['code'], error: 'Enter either an authenticator code or a recovery code',
});

export const verifyEmailSchema = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{43}$/, 'Enter a valid verification token') });
export const resendVerificationSchema = z.object({ universityEmail: emailField });
export const setPasswordSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/, 'Enter a valid password setup token'),
  password: z.string().min(15, 'Use at least 15 characters').max(72).refine(passwordByteLimit, 'Password must be at most 72 UTF-8 bytes'),
});
