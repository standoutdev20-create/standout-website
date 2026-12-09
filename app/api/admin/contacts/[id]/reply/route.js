import { NextResponse } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import { getDb } from '@/lib/mongodb'
import { createTransporter, escapeHtml } from '@/lib/mailer'

const MAX_REPLY = 5000

// Sends a reply to the person who sent the enquiry, then records it on the message.
// Only a successful send is recorded, so the history matches what the customer received.
export async function POST(request, { params }) {
  const { id } = await params
  const body = await request.json().catch(() => ({}))
  const message = String(body.message || '').trim()

  if (!message) {
    return NextResponse.json({ error: 'Write a reply before sending.' }, { status: 400 })
  }
  if (message.length > MAX_REPLY) {
    return NextResponse.json({ error: `Replies can be up to ${MAX_REPLY} characters.` }, { status: 400 })
  }

  try {
    const db = await getDb()
    const contact = await db.collection('contact_messages').findOne({ id })
    if (!contact) return NextResponse.json({ error: 'Message not found.' }, { status: 404 })

    const { transporter, user, to } = createTransporter()
    if (!transporter) {
      return NextResponse.json({ error: 'Email is not configured. Set SMTP_USER and SMTP_PASS in .env.' }, { status: 500 })
    }

    const replyTo = to || user
    const subject = `Re: your ${contact.service || 'project'} enquiry — StandoutDev`
    const sentAt = new Date()

    try {
      await transporter.sendMail({
        from: `"StandoutDev" <${user}>`,
        to: contact.email,
        replyTo,
        subject,
        text: [
          `Hi ${contact.name},`,
          '',
          message,
          '',
          '— StandoutDev',
          '',
          '---',
          'Your earlier message:',
          contact.description || '',
        ].join('\n'),
        html: `
          <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#111">
            <p>Hi ${escapeHtml(contact.name)},</p>
            <p style="white-space:pre-wrap">${escapeHtml(message)}</p>
            <p style="margin-top:24px">— StandoutDev</p>
            <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0" />
            <p style="color:#6b7280;font-size:13px">Your earlier message:</p>
            <p style="white-space:pre-wrap;background:#f5f5f5;padding:12px;border-radius:8px;color:#374151">${escapeHtml(contact.description || '')}</p>
          </div>
        `,
      })
    } catch (mailError) {
      console.error('Reply email failed:', mailError)
      return NextResponse.json({ error: 'Could not send the email. Check the SMTP settings and try again.' }, { status: 502 })
    }

    await db.collection('contact_messages').updateOne(
      { id },
      {
        $set: { read: true },
        $push: { replies: { id: uuidv4(), message, subject, to: contact.email, sentAt } },
      },
    )

    return NextResponse.json({ success: true, sentAt: sentAt.toISOString() })
  } catch (error) {
    console.error('Failed to send reply:', error)
    return NextResponse.json({ error: 'Failed to send the reply.' }, { status: 500 })
  }
}
