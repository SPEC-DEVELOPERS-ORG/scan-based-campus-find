// alertValidators.js - zod rules for saved alerts.
import { z } from 'zod';
import { CATEGORIES } from '../models/ItemReport.js';
import { objectIdString } from './common.js';

// Keywords are trimmed, lower-cased and duplicates are removed.
const keywords = z
  .array(z.string().trim().min(2, 'A keyword must be at least 2 characters').max(30, 'A keyword must be at most 30 characters'))
  .max(5, 'You can add at most 5 keywords')
  .transform((list) => [...new Set(list.map((word) => word.toLowerCase()))]);

export const createAlertSchema = z
  .object({
    category: z.enum(CATEGORIES).optional(),
    location: objectIdString.optional(),
    keywords: keywords.optional().default([]),
  })
  .refine((data) => data.category || data.location || data.keywords.length > 0, {
    error: 'Choose a category, a location or at least one keyword',
  });
