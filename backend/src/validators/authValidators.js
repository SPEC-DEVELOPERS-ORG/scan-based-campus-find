// authValidators.js - zod rules for register and login.
// Only the listed fields are accepted: anything else (like role) is thrown away.
import { z } from 'zod';
import config from '../config/env.js';

const emailField = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address'));

export const registerSchema = z.object({
  universityEmail: emailField.refine(
    (email) => config.allowedEmailDomains.includes(email.split('@')[1]),
    { error: `Use your university email (${config.allowedEmailDomains.join(', ')})` }
  ),
  // bcrypt only uses the first 72 bytes, so we limit the length to 72
  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters'),
  displayName: z.string().trim().max(50, 'Display name must be at most 50 characters').optional(),
});

export const loginSchema = z.object({
  universityEmail: emailField,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required').max(72),
});
