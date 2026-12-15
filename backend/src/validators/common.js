// common.js - small zod pieces used by many validators.
import { z } from 'zod';

// A MongoDB ObjectId as a string: exactly 24 hex characters.
export const objectIdString = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid id');

// ?page=1&limit=20 (limit max 50)
export const paginationQuery = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
};
