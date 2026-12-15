import rateLimit, { ipKeyGenerator } from 'express-rate-limit'

function keyByIpAndEmail(req: { ip?: string; body?: { email?: unknown } }): string {
  const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase() : ''
  const ipKey = req.ip ? ipKeyGenerator(req.ip) : 'unknown'
  return `${ipKey}:${email}`
}

// Credential stuffing / brute force on the single admin login.
export const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: keyByIpAndEmail,
  message: { error: 'Too many login attempts. Please try again later.' },
})

// forgot-password triggers an email send with no auth required.
export const emailSendRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: keyByIpAndEmail,
  message: { error: 'Too many requests. Please try again later.' },
})

// Password-reset / review-submission token checks — unauthenticated and
// keyed off a token guessing attempt, so limit by IP alone.
export const tokenRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again later.' },
})

// Public inquiry/review-submission forms — no login, so rate-limit by IP to
// blunt spam/abuse without needing an account.
export const publicSubmitRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many submissions. Please try again later.' },
})
