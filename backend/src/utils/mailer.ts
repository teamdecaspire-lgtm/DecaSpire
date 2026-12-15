import nodemailer from 'nodemailer'
import { env } from '../config/env'

// Decaspire's own sender. With no SMTP configured it logs instead of sending.
export async function sendMail(to: string, subject: string, html: string) {
  const { host, port, user, pass, from } = env.smtp
  if (!host || !user || !pass) {
    console.info(`[mailer] SMTP not configured — would send to ${to}: "${subject}"`)
    return
  }
  try {
    const transport = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } })
    await transport.sendMail({ from, to, subject, html })
  } catch (err) {
    console.error('[mailer] Failed to send email:', err)
  }
}
