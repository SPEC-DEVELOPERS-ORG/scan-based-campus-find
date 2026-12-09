import bcrypt from 'bcryptjs'
import { Router } from 'express'
import type { z } from 'zod'
import { HttpError } from '../../lib/http-error.js'
import { signToken } from '../../lib/jwt.js'
import { prisma } from '../../lib/prisma.js'
import { requireAuth } from '../../middleware/auth.js'
import { validateBody } from '../../middleware/validate.js'
import { loginSchema, registerSchema } from './auth.schemas.js'

export const authRouter = Router()

const publicUser = { id: true, email: true, name: true, role: true, createdAt: true } as const

// Self-registration always creates a STUDENT. Admins change roles from the dashboard.
authRouter.post('/register', validateBody(registerSchema), async (req, res) => {
  const { name, email, password } = req.body as z.infer<typeof registerSchema>

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) throw new HttpError(409, 'Email is already registered')

  const user = await prisma.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, 10) },
    select: publicUser,
  })
  res.status(201).json({ user, token: signToken({ sub: user.id, role: user.role }) })
})

authRouter.post('/login', validateBody(loginSchema), async (req, res) => {
  const { email, password } = req.body as z.infer<typeof loginSchema>

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Invalid email or password')
  }
  const { passwordHash: _omit, ...safeUser } = user
  res.json({ user: safeUser, token: signToken({ sub: user.id, role: user.role }) })
})

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.sub }, select: publicUser })
  if (!user) throw new HttpError(404, 'User not found')
  res.json({ user })
})
