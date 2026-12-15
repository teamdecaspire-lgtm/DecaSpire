import 'dotenv/config'

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing required env var: ${name}`)
  return value
}

export const env = {
  port: Number(process.env.PORT ?? 4300),
  databaseUrl: required('DATABASE_URL'),
  corsOrigin: process.env.CORS_ORIGIN ?? process.env.RENDER_EXTERNAL_URL ?? 'http://localhost:5300',
  appUrl: process.env.APP_URL ?? process.env.CORS_ORIGIN ?? process.env.RENDER_EXTERNAL_URL ?? 'http://localhost:5300',
  neonAuth: {
    baseUrl: required('NEON_AUTH_BASE_URL').replace(/\/$/, ''),
    allowedEmails: (process.env.STUDIO_ALLOWED_EMAILS ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean),
  },
  // Hosted mail: Brevo's HTTPS API (Render's free plan blocks SMTP ports).
  brevoApiKey: process.env.BREVO_API_KEY,
  // Decaspire's own outgoing mail (password resets).
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM ?? 'Decaspire <no-reply@example.com>',
  },
  // Connected products. Each one is reached server-to-server with its own key.
  artistPortfolio: {
    url: process.env.ARTIST_PORTFOLIO_API_URL ?? 'http://localhost:4000',
    key: process.env.ARTIST_PORTFOLIO_STUDIO_KEY,
  },
}
