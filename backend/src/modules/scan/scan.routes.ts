import { Router } from 'express'
import { HttpError } from '../../lib/http-error.js'
import { prisma } from '../../lib/prisma.js'

export const scanRouter = Router()

// Public: a phone scans a QR tag and the frontend calls this with the printed code.
scanRouter.get('/:code', async (req, res) => {
  const qrCode = await prisma.qrCode.findUnique({
    where: { code: String(req.params.code) },
    include: { location: true },
  })
  if (!qrCode || !qrCode.active) throw new HttpError(404, 'Unknown or inactive QR code')

  await prisma.qrCode.update({ where: { id: qrCode.id }, data: { scanCount: { increment: 1 } } })
  res.json({ location: qrCode.location, qrCode: { code: qrCode.code, label: qrCode.label } })
})
