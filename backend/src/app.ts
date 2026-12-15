import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from './config/env'
import { authMiddleware } from './middleware/auth'
import { authRouter } from './modules/auth/auth.routes'
import { studioRouter } from './modules/products/products.routes'
import { errorHandler } from './middleware/errorHandler'

export const app = express()

if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY))

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: { frameAncestors: ["'none'"], imgSrc: ["'self'", 'data:', 'https:'], upgradeInsecureRequests: null },
    },
  }),
)
app.use(cors({ origin: env.corsOrigin, credentials: true }))
app.use(express.json())

app.get('/health', (_req, res) => res.json({ ok: true }))

app.use('/api/auth', authRouter)
app.use('/api/studio', authMiddleware, studioRouter)

app.use(errorHandler)
