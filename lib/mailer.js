// Shared SMTP helper: the same Hostinger mailbox that sends contact-form alerts.
import nodemailer from 'nodemailer'

// Sends through the Hostinger mailbox on standoutdev.com (SSL on 465).
export function createTransporter() {
  const user = String(process.env.SMTP_USER || '').trim()
  const pass = String(process.env.SMTP_PASS || '')
  const host = process.env.SMTP_HOST || 'smtp.hostinger.com'
  const port = Number(process.env.SMTP_PORT || 465)

  if (!user || !pass) return { transporter: null, user, to: '' }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: { user, pass },
  })

  return {
    transporter,
    user,
    to: String(process.env.CONTACT_TO || user).trim(),
  }
}

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
