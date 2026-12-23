// adminValidators.js - zod rules for admin user routes.
import { z } from 'zod';
import config from '../config/env.js';

export const updateUserStatusSchema = z.object({
  accountStatus: z.enum(['ACTIVE', 'SUSPENDED'], { error: 'accountStatus must be ACTIVE or SUSPENDED' }),
});

const universityEmail = z.string().trim().toLowerCase().pipe(z.email()).refine(
  (email) => config.allowedEmailDomains.includes(email.split('@')[1]),
  { error: `Use your university email (${config.allowedEmailDomains.join(', ')})` }
);

export const adminCreateUserSchema = z.object({
  universityEmail,
  displayName: z.string().trim().min(1).max(50),
});

export const adminUsersQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(['PENDING', 'PENDING_VERIFICATION', 'PENDING_REVIEW', 'ACTIVE', 'SUSPENDED', 'DELETED']).optional(),
  role: z.enum(['STUDENT', 'ADMIN']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const deleteUserSchema = z.object({ reason: z.string().trim().min(3).max(300) });
