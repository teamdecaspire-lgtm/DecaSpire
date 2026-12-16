import { Router } from 'express'
import { z } from 'zod'
import { asyncHandler } from '../../utils/asyncHandler'
import { env } from '../../config/env'
import { prisma } from '../../db/client'
import { HttpError } from '../../utils/HttpError'
import { artistPortfolio } from './artistPortfolio.client'

export const studioRouter = Router()

// Decaspire's products. Artz by Gayathiri is connected; SkillTree and
// Commission Tracker get a client like artistPortfolio.client.ts when they join.
const PRODUCTS = [
  { key: 'artist-portfolio', name: 'Artz by Gayathiri', connected: Boolean(env.artistPortfolio.key) },
  { key: 'skilltree', name: 'SkillTree', connected: false },
  { key: 'commission-tracker', name: 'Commission Tracker', connected: false },
]

studioRouter.get(
  '/summary',
  asyncHandler(async (_req, res) => {
    let requests = { new: 0, contacted: 0, closed: 0, total: 0 }
    let reachable = false
    try {
      const snap = (await artistPortfolio.snapshot()) as { requests: typeof requests }
      requests = snap.requests
      reachable = true
    } catch {
      // The site being down shouldn't take the whole dashboard with it.
    }
    res.json({ requests, products: PRODUCTS.map((p) => (p.key === 'artist-portfolio' ? { ...p, reachable } : p)) })
  }),
)

studioRouter.get(
  '/site-requests',
  asyncHandler(async (_req, res) => {
    // Tag each request with the product it came from (one source today; the list
    // will merge SkillTree and Commission Tracker leads the same way).
    const source = { key: 'artist-portfolio', name: 'Artz by Gayathiri' }
    const rows = (await artistPortfolio.siteRequests()) as Record<string, unknown>[]
    res.json(rows.map((r) => ({ ...r, source })))
  }),
)

const statusSchema = z.object({ status: z.enum(['new', 'contacted', 'closed']) })

studioRouter.patch(
  '/site-requests/:id',
  asyncHandler(async (req, res) => {
    const { status } = statusSchema.parse(req.body)
    res.json(await artistPortfolio.setRequestStatus(req.params.id, status))
  }),
)

studioRouter.delete(
  '/site-requests/:id',
  asyncHandler(async (req, res) => {
    await artistPortfolio.removeRequest(req.params.id)
    res.status(204).end()
  }),
)

// ---- Feedback: bugs and feature ideas customers send from their own admin ----
const SOURCE = { key: 'artist-portfolio', name: 'Artz by Gayathiri' }

studioRouter.get(
  '/feedback',
  asyncHandler(async (_req, res) => {
    const rows = (await artistPortfolio.feedback()) as Record<string, unknown>[]
    res.json(rows.map((r) => ({ ...r, source: SOURCE })))
  }),
)

studioRouter.patch(
  '/feedback/:id',
  asyncHandler(async (req, res) => {
    const { status } = statusSchema.parse(req.body)
    res.json(await artistPortfolio.setFeedbackStatus(req.params.id, status))
  }),
)

studioRouter.delete(
  '/feedback/:id',
  asyncHandler(async (req, res) => {
    await artistPortfolio.removeFeedback(String(req.params.id))
    res.status(204).end()
  }),
)

// ---- Payments: tracked in the studio's own database ----
const paymentSchema = z.object({
  productKey: z.enum(['artist-portfolio', 'skilltree', 'commission-tracker']),
  description: z.string().trim().min(2).max(200),
  amount: z.number().int().positive().max(100_000_000),
  dueDate: z.string().date().optional(),
})

studioRouter.get(
  '/payments',
  asyncHandler(async (_req, res) => {
    const rows = await prisma.payment.findMany({ orderBy: [{ status: 'asc' }, { createdAt: 'desc' }] })
    const name = (k: string) => PRODUCTS.find((p) => p.key === k)?.name ?? k
    const sum = (s: 'pending' | 'paid') => rows.filter((r) => r.status === s).reduce((a, r) => a + r.amount, 0)
    res.json({
      totals: { pending: sum('pending'), paid: sum('paid') },
      payments: rows.map((r) => ({ ...r, productName: name(r.productKey) })),
    })
  }),
)

studioRouter.post(
  '/payments',
  asyncHandler(async (req, res) => {
    const { dueDate, ...rest } = paymentSchema.parse(req.body)
    res.status(201).json(await prisma.payment.create({ data: { ...rest, dueDate: dueDate ? new Date(dueDate) : null } }))
  }),
)

studioRouter.patch(
  '/payments/:id',
  asyncHandler(async (req, res) => {
    const { status } = z.object({ status: z.enum(['pending', 'paid']) }).parse(req.body)
    const existing = await prisma.payment.findUnique({ where: { id: req.params.id } })
    if (!existing) throw new HttpError(404, 'Payment not found')
    res.json(await prisma.payment.update({ where: { id: existing.id }, data: { status, paidAt: status === 'paid' ? new Date() : null } }))
  }),
)

studioRouter.delete(
  '/payments/:id',
  asyncHandler(async (req, res) => {
    await prisma.payment.deleteMany({ where: { id: req.params.id } })
    res.status(204).end()
  }),
)
