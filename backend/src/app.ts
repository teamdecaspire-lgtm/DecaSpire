import fs from 'fs'
import path from 'path'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from './config/env'
import { authMiddleware } from './middleware/auth'
import { publicMessagesRouter } from './modules/messages/messages.routes'
import { studioRouter } from './modules/products/products.routes'
import { errorHandler } from './middleware/errorHandler'

export const app = express()

if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY))

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        frameAncestors: ["'none'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        // The login page talks to Neon Auth directly from the browser.
        connectSrc: ["'self'", new URL(env.neonAuth.baseUrl).origin],
        upgradeInsecureRequests: null,
      },
    },
  }),
)
// Public website form: own CORS + small body limit, mounted before the studio's credentialed CORS.
app.use('/api/public/messages', express.json({ limit: '10kb' }), publicMessagesRouter)

app.use(cors({ origin: env.corsOrigin, credentials: true }))
app.use(express.json())

app.get('/health', (_req, res) => res.json({ ok: true }))

app.use('/api/studio', authMiddleware, studioRouter)

// Single-host mode (SERVE_FRONTEND=true, used on Render): serve the built SPA
// from this same origin so the refresh cookie stays same-site. Unknown
// non-/api GETs fall back to index.html so client-side routes survive a refresh.
if (process.env.SERVE_FRONTEND === 'true') {
  const frontendDist = path.resolve(process.env.FRONTEND_DIST ?? path.join(__dirname, '../../frontend/dist'))
  if (!fs.existsSync(path.join(frontendDist, 'index.html'))) {
    throw new Error(`SERVE_FRONTEND is set but no build found at ${frontendDist} - build the frontend first`)
  }
  app.use(express.static(frontendDist))
  app.get(/^\/(?!api(\/|$)|health$).*/, (_req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'))
  })
}

app.use(errorHandler)
