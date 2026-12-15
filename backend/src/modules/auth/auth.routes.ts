import { Router } from 'express'
import { asyncHandler } from '../../utils/asyncHandler'
import { authMiddleware } from '../../middleware/auth'
import { prisma } from '../../db/client'
import { HttpError } from '../../utils/HttpError'
import { clearRefreshTokenCookie, getRefreshTokenFromRequest, setRefreshTokenCookie } from '../../utils/cookies'
import { emailSendRateLimit, loginRateLimit, tokenRateLimit } from '../../middleware/rateLimit'
import { changePasswordSchema, forgotPasswordSchema, loginSchema, resetPasswordSchema } from './auth.schemas'
import * as authService from './auth.service'

export const authRouter = Router()

authRouter.post(
  '/login',
  loginRateLimit,
  asyncHandler(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body)
    const { user, accessToken, refreshToken } = await authService.login(email, password)
    setRefreshTokenCookie(res, refreshToken)
    res.json({ accessToken, user: { id: user.id, name: user.name, email: user.email} })
  }),
)

// The refresh token travels only as the httpOnly cookie set above — never in
// a body a script on the page could read.
authRouter.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const refreshToken = getRefreshTokenFromRequest(req)
    if (!refreshToken) throw new HttpError(401, 'Missing refresh token')
    const tokens = await authService.refresh(refreshToken)
    setRefreshTokenCookie(res, tokens.refreshToken)
    res.json({ accessToken: tokens.accessToken })
  }),
)

authRouter.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const refreshToken = getRefreshTokenFromRequest(req)
    if (refreshToken) await authService.logout(refreshToken)
    clearRefreshTokenCookie(res)
    res.status(204).send()
  }),
)

authRouter.get(
  '/me',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const user = await prisma.studioUser.findUnique({ where: { id: req.user.id } })
    if (!user) throw new HttpError(401, 'Invalid credentials')
    res.json({ user: { id: user.id, name: user.name, email: user.email } })
  }),
)

authRouter.post(
  '/change-password',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body)
    const { user, accessToken, refreshToken } = await authService.changePassword(req.user.id, currentPassword, newPassword)
    setRefreshTokenCookie(res, refreshToken)
    res.json({ accessToken, user: { id: user.id, name: user.name, email: user.email} })
  }),
)

authRouter.post(
  '/forgot-password',
  emailSendRateLimit,
  asyncHandler(async (req, res) => {
    const { email } = forgotPasswordSchema.parse(req.body)
    await authService.requestPasswordReset(email)
    res.json({ message: 'If that email has an account, a reset link has been sent.' })
  }),
)

authRouter.get(
  '/reset-password',
  tokenRateLimit,
  asyncHandler(async (req, res) => {
    const token = typeof req.query.token === 'string' ? req.query.token : ''
    const valid = token ? await authService.checkPasswordResetToken(token) : false
    res.json({ valid })
  }),
)

authRouter.post(
  '/reset-password',
  tokenRateLimit,
  asyncHandler(async (req, res) => {
    const { token, password } = resetPasswordSchema.parse(req.body)
    await authService.resetPassword(token, password)
    res.json({ message: 'Password reset. You can now log in.' })
  }),
)
