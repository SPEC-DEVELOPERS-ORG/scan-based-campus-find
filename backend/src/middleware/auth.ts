import type { NextFunction, Request, Response } from 'express'
import type { Role } from '../generated/prisma/client.js'
import { HttpError } from '../lib/http-error.js'
import { verifyToken, type TokenPayload } from '../lib/jwt.js'

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: TokenPayload
    }
  }
}

/** Rejects the request unless it carries a valid `Authorization: Bearer <token>` header. */
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return next(new HttpError(401, 'Missing bearer token'))
  }
  try {
    req.user = verifyToken(header.slice('Bearer '.length))
    next()
  } catch {
    next(new HttpError(401, 'Invalid or expired token'))
  }
}

/** Use after requireAuth. Allows the request only if the user has one of the given roles. */
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new HttpError(401, 'Not authenticated'))
    if (!roles.includes(req.user.role)) return next(new HttpError(403, 'Forbidden'))
    next()
  }
}
