import { z } from 'zod'
import { LocationCategory } from '../../generated/prisma/enums.js'

export const locationSchema = z.object({
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().max(2000).optional(),
  category: z.enum(LocationCategory).default(LocationCategory.OTHER),
  building: z.string().trim().max(100).optional(),
  floor: z.string().trim().max(20).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
})

export const updateLocationSchema = locationSchema.partial()

export const createQrCodeSchema = z.object({
  label: z.string().trim().max(100).optional(),
})
