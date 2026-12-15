import { z } from 'zod'

// Length matters more than composition per NIST 800-63B, but a bare 8-char
// minimum still lets the weakest passwords through — raises the floor and
// adds the cheapest composition checks (one of each case + a digit).
export const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(100)
  // bcrypt only hashes the first 72 bytes and silently ignores the rest.
  .refine((v) => Buffer.byteLength(v, 'utf8') <= 72, {
    message: 'Password must be at most 72 bytes',
  })
  .refine((v) => /[a-z]/.test(v), { message: 'Password must include a lowercase letter' })
  .refine((v) => /[A-Z]/.test(v), { message: 'Password must include an uppercase letter' })
  .refine((v) => /[0-9]/.test(v), { message: 'Password must include a number' })
