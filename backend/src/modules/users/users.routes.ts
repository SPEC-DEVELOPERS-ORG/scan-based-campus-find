import { Router } from 'express'
import { z } from 'zod'
import { Role } from '../../generated/prisma/enums.js'
import { HttpError } from '../../lib/http-error.js'
import { prisma } from '../../lib/prisma.js'
import { requireAuth, requireRole } from '../../middleware/auth.js'
import { validateBody } from '../../middleware/validate.js'

export const usersRouter = Router()

usersRouter.use(requireAuth, requireRole(Role.ADMIN))

const publicUser = { id: true, email: true, name: true, role: true, createdAt: true } as const

usersRouter.get('/', async (_req, res) => {
  const users = await prisma.user.findMany({ select: publicUser, orderBy: { createdAt: 'desc' } })
  res.json({ users })
})

const updateRoleSchema = z.object({ role: z.enum(Role) })

usersRouter.patch('/:id/role', validateBody(updateRoleSchema), async (req, res) => {
  const { role } = req.body as z.infer<typeof updateRoleSchema>
  const id = String(req.params.id)
  if (id === req.user!.sub) throw new HttpError(400, 'You cannot change your own role')

  const exists = await prisma.user.findUnique({ where: { id }, select: { id: true } })
  if (!exists) throw new HttpError(404, 'User not found')

  const user = await prisma.user.update({ where: { id }, data: { role }, select: publicUser })
  res.json({ user })
})
