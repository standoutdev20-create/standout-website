'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { Upload, Users, UserPlus, AlarmClock, UserX, Trophy } from 'lucide-react'
import { STATUSES } from '@/lib/crm/constants'
import { ADMIN_CRM } from '@/lib/constants/admin'
import {
  Empty, LoadError, PageHeader, card, describeActivity, formatWhen, money, primaryButton, secondaryButton, useApi,
} from './shared'

export default function Overview() {
  const dayStart = useMemo(() => new Date(new Date().setHours(0, 0, 0, 0)).toISOString(), [])
  const { data, error } = useApi(`/api/admin/crm/stats?dayStart=${encodeURIComponent(dayStart)}`)

  const total = data?.total || 0
  const won = data?.statuses?.won
  const tiles = [
    { label: 'Total leads', value: total, icon: Users, href: `${ADMIN_CRM}/leads` },
    { label: 'Unassigned', value: data?.unassigned || 0, icon: UserX, href: `${ADMIN_CRM}/leads?assigned=none` },
    { label: 'Overdue follow-ups', value: data?.overdue || 0, icon: AlarmClock, href: `${ADMIN_CRM}/leads?followUp=overdue`, alert: data?.overdue > 0 },
    { label: `Converted · ${money(won?.value || 0)}`, value: won?.count || 0, icon: Trophy, href: `${ADMIN_CRM}/leads?status=won` },
  ]

  return (
    <div>
      <PageHeader title="Lead CRM" subtitle="Live view of every lead and what each person is doing with it.">
        <Link href={`${ADMIN_CRM}/team`} className={secondaryButton}><UserPlus size={16} /> Add account</Link>
        <Link href={`${ADMIN_CRM}/import`} className={primaryButton}><Upload size={16} /> Import leads</Link>
      </PageHeader>
      <LoadError error={error} />

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(({ label, value, icon: Icon, href, alert }) => (
          <Link key={href} href={href} className={`${card} p-5 transition-colors hover:border-slate-300 hover:bg-slate-50`}>
            <Icon size={18} className={alert ? 'text-red-600' : 'text-cyan-600'} />
            <p className={`mt-4 text-2xl font-bold ${alert ? 'text-red-600' : 'text-slate-900'}`}>{data ? value : '–'}</p>
            <p className="mt-1 text-sm text-slate-500">{label}</p>
          </Link>
        ))}
      </div>

      <section className={`${card} mt-8 p-6`}>
        <h2 className="text-sm font-semibold text-slate-800">Pipeline</h2>
        <div className="mt-4 space-y-2.5">
          {STATUSES.map((s) => {
            const count = data?.statuses?.[s.value]?.count || 0
            return (
              <Link key={s.value} href={`${ADMIN_CRM}/leads?status=${s.value}`} className="group flex items-center gap-3 text-sm">
                <span className="w-28 shrink-0 text-slate-600 group-hover:text-slate-900">{s.label}</span>
                <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <span className={`block h-full rounded-full ${s.bar}`} style={{ width: total ? `${(count / total) * 100}%` : 0 }} />
                </span>
                <span className="w-12 shrink-0 text-right font-medium tabular-nums text-slate-800">{count}</span>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold text-slate-800">Team &amp; customer performance</h2>
        {data && !data.team.length ? (
          <Empty>No accounts yet. Add an employee or customer to start assigning leads.</Empty>
        ) : (
          <div className={`${card} overflow-x-auto`}>
            <table className="w-full min-w-[720px] text-sm">
              <thead className="border-b border-slate-100 text-left text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  {['Person', 'Leads', 'Untouched', 'Open', 'Overdue', 'Converted', 'Conversion rate', 'Today', 'Last contact'].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.team || []).map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link href={`${ADMIN_CRM}/leads?assigned=${u.id}`} className="font-medium text-slate-800 hover:text-blue-600">{u.name}</Link>
                      <p className="text-xs capitalize text-slate-400">{u.role}{u.active ? '' : ' · disabled'}</p>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{u.total}</td>
                    <td className="px-4 py-3 tabular-nums">{u.untouched}</td>
                    <td className="px-4 py-3 tabular-nums">{u.open}</td>
                    <td className={`px-4 py-3 tabular-nums ${u.overdue ? 'font-semibold text-red-600' : ''}`}>{u.overdue}</td>
                    <td className="px-4 py-3 tabular-nums text-emerald-700">{u.won}</td>
                    <td className="px-4 py-3 tabular-nums">{u.won + u.lost ? `${Math.round((u.won / (u.won + u.lost)) * 100)}%` : '—'}</td>
                    <td className="px-4 py-3 tabular-nums">{u.activitiesToday}</td>
                    <td className="px-4 py-3 text-slate-500">{formatWhen(u.lastContactedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={`${card} mt-8`}>
        <h2 className="border-b border-slate-100 px-6 py-4 text-sm font-semibold text-slate-800">Latest activity from the app</h2>
        {data?.recent?.length ? (
          <ul className="divide-y divide-slate-100">
            {data.recent.map((a) => (
              <li key={a.id}>
                <Link href={`${ADMIN_CRM}/leads/${a.leadId}`} className="flex flex-wrap items-baseline justify-between gap-2 px-6 py-3 text-sm hover:bg-slate-50">
                  <span className="text-slate-600">
                    <span className="font-medium text-slate-800">{a.userName}</span> · {a.leadName || a.leadPhone || 'Lead'} — {describeActivity(a)}
                  </span>
                  <span className="text-xs text-slate-400">{formatWhen(a.at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-6 py-8 text-center text-sm text-slate-500">Nothing yet. Calls, notes and status changes made on mobile appear here.</p>
        )}
      </section>
    </div>
  )
}
