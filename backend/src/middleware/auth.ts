import { NextFunction, Request, Response } from 'express'
import { prisma } from '../db/client'
import { verifyAccessToken } from '../utils/jwt'
import { HttpError } from '../utils/HttpError'
import { asyncHandler } from '../utils/asyncHandler'

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user: { id: string; email: string; name: string }
    }
  }
}

// Every /api/studio route needs a valid access token. isActive is re-read so a
// deactivated account stops working at once, not after the token's 15 minutes.
export const authMiddleware = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) throw new HttpError(401, 'Missing bearer token')
  let userId: string
  try {
    userId = verifyAccessToken(header.slice('Bearer '.length)).userId
  } catch {
    throw new HttpError(401, 'Invalid or expired token')
  }
  const user = await prisma.studioUser.findUnique({ where: { id: userId } })
  if (!user || !user.isActive) throw new HttpError(401, 'Invalid or expired token')
  req.user = { id: user.id, email: user.email, name: user.name }
  next()
})
