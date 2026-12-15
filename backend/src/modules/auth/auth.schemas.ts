import { z } from 'zod'
import { passwordSchema } from '../../utils/passwordSchema'

// A bare non-empty check, not passwordSchema — a password created under an
// older rule must still be able to log in.
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
})

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: passwordSchema,
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
})
