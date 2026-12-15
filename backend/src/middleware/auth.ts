import { NextFunction, Request, Response } from 'express'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { env } from '../config/env'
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

// Login is handled by Neon Auth. The browser sends the short-lived JWT Neon
// issued; we verify its signature against Neon's published keys (cached by jose).
const jwks = createRemoteJWKSet(new URL(`${env.neonAuth.baseUrl}/.well-known/jwks.json`))
const issuer = new URL(env.neonAuth.baseUrl).origin

export const authMiddleware = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) throw new HttpError(401, 'Missing bearer token')
  let payload
  try {
    ;({ payload } = await jwtVerify(header.slice('Bearer '.length), jwks, { issuer }))
  } catch {
    throw new HttpError(401, 'Invalid or expired token')
  }
  const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : ''
  if (!payload.sub || !email) throw new HttpError(401, 'Invalid or expired token')
  // Optional extra lock: only these emails may use the studio.
  if (env.neonAuth.allowedEmails.length && !env.neonAuth.allowedEmails.includes(email)) {
    throw new HttpError(403, 'This account is not allowed to use Decaspire Studio')
  }
  req.user = { id: payload.sub, email, name: typeof payload.name === 'string' ? payload.name : email }
  next()
})
