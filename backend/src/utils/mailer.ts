import nodemailer from 'nodemailer'
import { env } from '../config/env'

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email'

// "Decaspire <no-reply@x.com>" -> { name, email }; a bare address works too.
function parseFrom(from: string): { name?: string; email: string } {
  const match = from.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/)
  return match ? { name: match[1] || undefined, email: match[2].trim() } : { email: from.trim() }
}

async function sendViaBrevo(apiKey: string, to: string, subject: string, html: string) {
  const res = await fetch(BREVO_ENDPOINT, {
    method: 'POST',
    headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: parseFrom(env.smtp.from), to: [{ email: to }], subject, htmlContent: html }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`Brevo API ${res.status}: ${await res.text()}`)
}

// Brevo when BREVO_API_KEY is set (hosted), else SMTP, else just log.
export async function sendMail(to: string, subject: string, html: string) {
  const { host, port, user, pass, from } = env.smtp
  try {
    if (env.brevoApiKey) {
      await sendViaBrevo(env.brevoApiKey, to, subject, html)
    } else if (host && user && pass) {
      const transport = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } })
      await transport.sendMail({ from, to, subject, html })
    } else {
      console.info(`[mailer] Email not configured - would send to ${to}: "${subject}"`)
    }
  } catch (err) {
    console.error('[mailer] Failed to send email:', err)
  }
}
