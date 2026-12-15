import { Router } from 'express'
import cors from 'cors'
import { z } from 'zod'
import { prisma } from '../../db/client'
import { asyncHandler } from '../../utils/asyncHandler'
import { publicSubmitRateLimit } from '../../middleware/rateLimit'

// Public endpoint for the Decaspire website (served from Hostinger). Origins
// come from PUBLIC_FORM_ORIGINS (comma-separated), separate from the studio's
// own CORS_ORIGIN so the website never gets credentialed access to the API.
const allowed = (process.env.PUBLIC_FORM_ORIGINS ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.union([z.literal(''), z.string().trim().email().max(200)]).optional(),
  message: z.string().trim().min(1).max(2000),
  website: z.string().optional(), // honeypot: real users leave this empty
})

export const publicMessagesRouter = Router()

publicMessagesRouter.use(cors({ origin: allowed, methods: ['POST', 'OPTIONS'] }))

publicMessagesRouter.post(
  '/',
  publicSubmitRateLimit,
  asyncHandler(async (req, res) => {
    const parsed = schema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ error: 'Name and message are required.' })
    const { name, email, message, website } = parsed.data
    // Bots fill the hidden field: pretend success, store nothing.
    if (website) return res.json({ ok: true })
    await prisma.message.create({ data: { name, email: email || null, message } })
    res.status(201).json({ ok: true })
  }),
)
