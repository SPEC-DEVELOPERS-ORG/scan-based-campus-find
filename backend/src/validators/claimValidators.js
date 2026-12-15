// claimValidators.js - zod rules for claims.
import { z } from 'zod';
import { CLAIM_STATUSES } from '../models/Claim.js';
import { objectIdString, paginationQuery } from './common.js';

// POST /items/:id/claims  { answers: [{ questionId, answerText }] }
export const submitClaimSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: objectIdString,
        answerText: z.string({ error: 'Answer is required' }).trim().min(1, 'Answer is required').max(500, 'Answer must be at most 500 characters'),
      })
    )
    .min(1, 'Answer the verification questions')
    .max(2),
});

// PATCH /admin/claims/:id  { decision: "APPROVED" | "REJECTED", note }
export const reviewClaimSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED'], { error: 'decision must be APPROVED or REJECTED' }),
  note: z.string().trim().max(500, 'Note must be at most 500 characters').optional(),
});

// GET /admin/claims?status=&page=&limit=
export const adminClaimsQuerySchema = z.object({
  status: z.enum(CLAIM_STATUSES).optional(),
  ...paginationQuery,
});
