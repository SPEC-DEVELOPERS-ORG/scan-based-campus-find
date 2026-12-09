import { randomBytes } from 'node:crypto'
import { Router } from 'express'
import type { z } from 'zod'
import { Role } from '../../generated/prisma/enums.js'
import { HttpError } from '../../lib/http-error.js'
import { prisma } from '../../lib/prisma.js'
import { requireAuth, requireRole } from '../../middleware/auth.js'
import { validateBody } from '../../middleware/validate.js'
import { createQrCodeSchema, locationSchema, updateLocationSchema } from './locations.schemas.js'

export const locationsRouter = Router()

const adminOnly = [requireAuth, requireRole(Role.ADMIN)]

async function findLocationOr404(id: string) {
  const location = await prisma.location.findUnique({ where: { id }, include: { qrCodes: true } })
  if (!location) throw new HttpError(404, 'Location not found')
  return location
}

// Public: anyone can browse campus locations.
locationsRouter.get('/', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : ''
  const locations = await prisma.location.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { building: { contains: q, mode: 'insensitive' } },
          ],
        }
      : undefined,
    orderBy: { name: 'asc' },
  })
  res.json({ locations })
})

locationsRouter.get('/:id', async (req, res) => {
  res.json({ location: await findLocationOr404(String(req.params.id)) })
})

locationsRouter.post('/', ...adminOnly, validateBody(locationSchema), async (req, res) => {
  const location = await prisma.location.create({ data: req.body as z.infer<typeof locationSchema> })
  res.status(201).json({ location })
})

locationsRouter.patch('/:id', ...adminOnly, validateBody(updateLocationSchema), async (req, res) => {
  const id = String(req.params.id)
  await findLocationOr404(id)
  const location = await prisma.location.update({
    where: { id },
    data: req.body as z.infer<typeof updateLocationSchema>,
  })
  res.json({ location })
})

locationsRouter.delete('/:id', ...adminOnly, async (req, res) => {
  const id = String(req.params.id)
  await findLocationOr404(id)
  await prisma.location.delete({ where: { id } })
  res.status(204).end()
})

// Issue a new QR code for a location. The returned `code` is what gets printed on the tag.
locationsRouter.post('/:id/qr-codes', ...adminOnly, validateBody(createQrCodeSchema), async (req, res) => {
  const id = String(req.params.id)
  await findLocationOr404(id)
  const { label } = req.body as z.infer<typeof createQrCodeSchema>
  const qrCode = await prisma.qrCode.create({
    data: { locationId: id, label, code: randomBytes(6).toString('base64url') },
  })
  res.status(201).json({ qrCode })
})
