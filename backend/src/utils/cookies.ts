import { Request, Response } from 'express'
import { env } from '../config/env'

export const REFRESH_COOKIE_NAME = 'refresh_token'

// Express's res.cookie/clearCookie need no extra dependency, but reading a
// cookie back off the request does — rather than pull in cookie-parser for
// one field, parse the one header we need by hand.
function parseCookieHeader(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {}
  if (!header) return out
  for (const part of header.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const value = part.slice(idx + 1).trim()
    if (key) out[key] = decodeURIComponent(value)
  }
  return out
}

export function getRefreshTokenFromRequest(req: Request): string | undefined {
  return parseCookieHeader(req.headers.cookie)[REFRESH_COOKIE_NAME]
}

// httpOnly so an XSS bug can't read it off document.cookie; sameSite: 'lax'
// so a cross-site page can't trigger a refresh/logout with it either. Scoped
// to /api/auth so it's never sent on ordinary API calls.
const cookieOptions = {
  httpOnly: true,
  // COOKIE_SECURE=false lets the app run over plain HTTP (e.g. hosted on a
  // LAN IP), where browsers silently drop `secure` cookies and refresh breaks.
  secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/api/auth',
}

export function setRefreshTokenCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...cookieOptions,
    maxAge: env.jwt.refreshTtlDays * 24 * 60 * 60 * 1000,
  })
}

export function clearRefreshTokenCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE_NAME, cookieOptions)
}
