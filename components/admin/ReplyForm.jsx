'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useConfirm } from './ConfirmProvider'
import { formatDate } from '@/lib/formatDate'

const MAX = 5000



// Reply to the person who sent the enquiry, and show the replies already sent.
export default function ReplyForm({ msg }) {
  const router = useRouter()
  const confirm = useConfirm()
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const replies = msg.replies || []

  async function send() {
    const message = text.trim()
    if (!message) return
    const ok = await confirm({
      title: `Send this reply to ${msg.email}?`,
      description: 'The email is sent right away from the StandoutDev mailbox and cannot be recalled.',
      confirmLabel: 'Send reply',
    })
    if (!ok) return

    setSending(true)
    try {
      const res = await fetch(`/api/admin/contacts/${msg.id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.status === 401) throw new Error('Your session expired — sign in again.')
      if (!res.ok) throw new Error(data.error || 'Failed to send the reply.')
      toast.success(`Reply sent to ${msg.email}.`)
      setText('')
      router.refresh()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="mt-5 space-y-4">
      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
        <label htmlFor={`reply-${msg.id}`} className="text-sm font-medium text-slate-700">
          Reply to {msg.name}
        </label>
        <Textarea
          id={`reply-${msg.id}`}
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX))}
          placeholder="Write your reply. It will be sent to their email address."
          rows={5}
          disabled={sending}
          className="mt-2 bg-white"
        />
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-400">
            {text.length}/{MAX} · Sent from the StandoutDev mailbox
          </span>
          <Button size="sm" onClick={send} disabled={sending || !text.trim()}>
            {sending ? 'Sending…' : 'Send reply'}
          </Button>
        </div>
      </div>

      {replies.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Replies sent ({replies.length})
          </p>
          <ul className="mt-2 space-y-3">
            {replies.map((r) => (
              <li key={r.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span>To {r.to}</span>
                  <span>{formatDate(r.sentAt)}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{r.message}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
