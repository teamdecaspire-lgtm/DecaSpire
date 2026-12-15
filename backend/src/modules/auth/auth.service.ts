import crypto from 'crypto'
import { prisma } from '../../db/client'
import { env } from '../../config/env'
import { sendMail } from '../../utils/mailer'
import { hashPassword, verifyPassword } from '../../utils/password'
import { generateRefreshToken, hashRefreshToken, refreshTokenExpiry, signAccessToken } from '../../utils/jwt'
import { generateVerificationToken, hashVerificationToken, verificationTokenExpiry } from '../../utils/verificationToken'
import { HttpError } from '../../utils/HttpError'

async function issueTokenPair(userId: string) {
  const accessToken = signAccessToken({ userId })
  const { token: refreshToken, hash } = generateRefreshToken()
  await prisma.refreshToken.create({
    data: { userId, tokenHash: hash, expiresAt: refreshTokenExpiry() },
  })
  return { accessToken, refreshToken }
}

const LOCKOUT_THRESHOLD = 5
const LOCKOUT_DURATION_MS = 15 * 60 * 1000

// A throwaway bcrypt hash compared against when no account matches, so login
// spends comparable time whether or not the email is registered — otherwise
// the response-time difference would reveal which emails exist.
let dummyHashPromise: Promise<string> | null = null
function dummyPasswordHash(): Promise<string> {
  if (!dummyHashPromise) dummyHashPromise = hashPassword(crypto.randomBytes(32).toString('hex'))
  return dummyHashPromise
}

export async function login(email: string, password: string) {
  const user = await prisma.studioUser.findUnique({ where: { email } })
  if (!user || !user.isActive) {
    await verifyPassword(password, await dummyPasswordHash())
    throw new HttpError(401, 'Invalid credentials')
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new HttpError(423, 'Too many failed attempts. Please try again later.')
  }

  const valid = await verifyPassword(password, user.passwordHash)
  if (!valid) {
    const attempts = user.failedLoginAttempts + 1
    const locking = attempts >= LOCKOUT_THRESHOLD
    await prisma.studioUser.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: locking ? 0 : attempts,
        lockedUntil: locking ? new Date(Date.now() + LOCKOUT_DURATION_MS) : null,
      },
    })
    throw new HttpError(401, 'Invalid credentials')
  }

  if (user.failedLoginAttempts > 0 || user.lockedUntil) {
    await prisma.studioUser.update({ where: { id: user.id }, data: { failedLoginAttempts: 0, lockedUntil: null } })
  }

  const tokens = await issueTokenPair(user.id)
  return { user, ...tokens }
}

export async function refresh(refreshToken: string) {
  const tokenHash = hashRefreshToken(refreshToken)
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } })
  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    throw new HttpError(401, 'Invalid refresh token')
  }

  const user = await prisma.studioUser.findUnique({ where: { id: stored.userId } })
  if (!user || !user.isActive) throw new HttpError(401, 'Invalid refresh token')

  // Rotate: revoke the used token, issue a fresh pair.
  await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } })

  return issueTokenPair(user.id)
}

export async function logout(refreshToken: string) {
  const tokenHash = hashRefreshToken(refreshToken)
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await prisma.studioUser.findUnique({ where: { id: userId } })
  if (!user) throw new HttpError(401, 'Invalid credentials')

  const valid = await verifyPassword(currentPassword, user.passwordHash)
  if (!valid) throw new HttpError(401, 'Current password is incorrect')

  const passwordHash = await hashPassword(newPassword)
  const updated = await prisma.studioUser.update({ where: { id: userId }, data: { passwordHash } })

  // Invalidate every other active session before issuing the fresh pair.
  await prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } })

  const tokens = await issueTokenPair(updated.id)
  return { user: updated, ...tokens }
}

// Never reveals whether the email exists — always returns normally, only
// emails a link when it does.
export async function requestPasswordReset(email: string) {
  const user = await prisma.studioUser.findUnique({ where: { email } })
  if (!user || !user.isActive) return

  const { token, hash } = generateVerificationToken()
  await prisma.$transaction([
    prisma.passwordResetToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
    prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: hash, expiresAt: verificationTokenExpiry() },
    }),
  ])

  await sendMail(
    user.email,
    'Reset your password',
    `<p>We received a request to reset your password. Click below to set a new one.</p>
     <p><a href="${env.appUrl}/reset-password?token=${token}">Reset password</a></p>
     <p>This link expires in 24 hours. If you didn't request this, you can ignore this email.</p>`,
  )
}

export async function checkPasswordResetToken(token: string) {
  const tokenHash = hashVerificationToken(token)
  const stored = await prisma.passwordResetToken.findUnique({ where: { tokenHash } })
  return Boolean(stored && !stored.usedAt && stored.expiresAt >= new Date())
}

export async function resetPassword(token: string, password: string) {
  const tokenHash = hashVerificationToken(token)
  const stored = await prisma.passwordResetToken.findUnique({ where: { tokenHash } })
  if (!stored || stored.usedAt || stored.expiresAt < new Date()) {
    throw new HttpError(400, 'Invalid or expired reset link')
  }

  const passwordHash = await hashPassword(password)
  await prisma.$transaction(async (tx) => {
    await tx.studioUser.update({ where: { id: stored.userId }, data: { passwordHash } })
    await tx.passwordResetToken.update({ where: { id: stored.id }, data: { usedAt: new Date() } })
    await tx.refreshToken.updateMany({ where: { userId: stored.userId, revokedAt: null }, data: { revokedAt: new Date() } })
  })
}
