// locationValidators.js - zod rules for admin location routes.
import { z } from 'zod';

const name = z.string({ error: 'Name is required' }).trim().min(2, 'Name must be at least 2 characters').max(80);
const buildingCode = z.string().trim().max(20, 'Building code must be at most 20 characters');

export const createLocationSchema = z.object({
  name,
  buildingCode: buildingCode.optional(),
  isActive: z.boolean().optional(),
});

export const updateLocationSchema = z
  .object({
    name: name.optional(),
    buildingCode: buildingCode.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { error: 'Send at least one field to change' });
