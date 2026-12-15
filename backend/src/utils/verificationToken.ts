import crypto from 'crypto'

// Same shape as jwt.ts's refresh-token helpers: an opaque random token handed
// to the client, only its hash stored — a stolen DB dump can't be replayed as
// a valid link. Reused for password-reset links and for the post-sale
// review-request link (see modules/sales/sales.service.ts).
export function generateVerificationToken(): { token: string; hash: string } {
  const token = crypto.randomBytes(32).toString('hex')
  return { token, hash: hashVerificationToken(token) }
}

export function hashVerificationToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export function verificationTokenExpiry(days = 1): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000)
}
