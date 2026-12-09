import type { NextFunction, Request, Response } from 'express'
import type { ZodType } from 'zod'

/** Validates req.body against a zod schema and replaces it with the parsed value. */
export function validateBody(schema: ZodType) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body)
    if (!result.success) return next(result.error)
    req.body = result.data
    next()
  }
}
