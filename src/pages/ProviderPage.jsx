import { useState } from 'react'
import { LogOut, ShieldCheck, Clock, Users, CheckCircle2, XCircle, Inbox, Loader2, EyeOff } from 'lucide-react'
import { api, useLive } from '../lib/api'
import { timeAgo } from '../lib/i18n'
import { Card } from '../components/ui'

const NEED = { health: 'Health', psychosocial: 'Counselling', legal: 'Legal', safety: 'Safety', livelihood: 'Livelihood', children: 'Children' }
const URGENCY = { high: ['Urgent', 'bg-danger-600 text-white'], medium: ['This week', 'bg-gold-100 text-gold-600'], low: ['When possible', 'bg-forest-100 text-forest-700'] }
const STATUS = { sent: ['New', 'bg-clay-600 text-white'], accepted: ['Accepted', 'bg-gold-100 text-gold-600'], completed: ['Completed', 'bg-forest-700 text-white'], declined: ['Declined', 'bg-sand-200 text-muted'] }

// One-Stop Centres, legal aid, clinics and counsellors see ONLY referrals sent to them,
// and ONLY the summary the survivor agreed to share. They report back so nothing gets lost.
export default function ProviderPage({ me, logout }) {
  const { data } = useLive('/provider/referrals', ['referrals'])
  if (!data) return <div className="grid h-full place-items-center paper"><Loader2 className="animate-spin text-forest-700" /></div>
  const { service, referrals } = data
  const counts = referrals.reduce((m, r) => ({ ...m, [r.status]: (m[r.status] ?? 0) + 1 }), {})

  return (
    <div className="paper min-h-full">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-forest-900 px-4 py-4 text-sand-50 sm:px-8">
        <div>
          <p className="font-display text-xl">Mewcha <span className="font-sans text-sm text-forest-200">· Service provider portal</span></p>
          <p className="text-xs text-forest-200">{service.name} · {service.typeLabel} · {service.area}</p>
        </div>
        <span className="ml-auto text-sm">{me.name}</span>
        <button onClick={logout} title="Sign out" className="rounded-md p-1.5 hover:bg-white/10"><LogOut size={16} /></button>
      </header>

      <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-8">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {[['New', counts.sent ?? 0, Inbox], ['Accepted', counts.accepted ?? 0, Clock], ['Completed', counts.completed ?? 0, CheckCircle2], ['Declined', counts.declined ?? 0, XCircle]].map(([l, v, Icon]) => (
            <Card key={l} className="p-4"><p className="flex items-center justify-between text-xs text-muted">{l} <Icon size={15} /></p><p className="mt-1 font-display text-3xl text-forest-950">{v}</p></Card>
          ))}
        </div>
        <p className="flex items-start gap-2 rounded-xl bg-forest-100/70 px-4 py-3 text-sm text-forest-800">
          <EyeOff size={16} className="mt-0.5 shrink-0" /> You only see what she agreed to share with your service. Her answers, the abuser's details and her location stay with her caseworker.
        </p>
        {referrals.length === 0 && <Card className="p-8 text-center text-sm text-muted">No referrals yet.</Card>}
        {referrals.map((r) => <ReferralCard key={r.id} r={r} />)}
      </div>
    </div>
  )
}

function ReferralCard({ r }) {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const update = async (status) => {
    setBusy(true)
    try { await api(`/provider/referrals/${r.id}`, { method: 'POST', body: { status, ...(note ? { note } : {}) } }); setNote('') } finally { setBusy(false) }
  }
  const [uLabel, uTone] = URGENCY[r.urgency]
  const [sLabel, sTone] = STATUS[r.status]
  const open = r.status === 'sent' || r.status === 'accepted'
  return (
    <Card className={`p-4 sm:p-5 ${r.status === 'sent' ? 'ring-2 ring-clay-500/40' : ''}`}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex-1">
          <p className="text-xs text-muted">Referral {r.id} · {timeAgo(r.createdAt)}</p>
          <p className="font-display text-2xl text-forest-950">{r.alias}</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${uTone}`}>{uLabel}</span>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${sTone}`}>{sLabel}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {r.needs.map((n) => <span key={n} className="rounded-full bg-sand-100 px-2.5 py-0.5 text-xs font-semibold text-forest-800">{NEED[n]}</span>)}
        <span className="flex items-center gap-1 rounded-full bg-sand-100 px-2.5 py-0.5 text-xs text-muted"><Clock size={11} /> {r.safeTime ? `Contact: ${r.safeTime}` : 'Contact via caseworker only'}</span>
      </div>
      <p className="mt-3 rounded-xl bg-sand-50 p-3 text-[14px] leading-relaxed">{r.summary}</p>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-forest-700"><ShieldCheck size={13} /> Shared with her consent</p>
      {r.outcomeNote && <p className="mt-2 text-sm text-muted">Outcome: “{r.outcomeNote}”</p>}
      {open && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-sand-200 pt-4">
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Short outcome note for the caseworker (optional)"
            className="w-full rounded-lg border border-sand-300 px-3 py-2 text-sm outline-none focus:border-forest-600 sm:w-auto sm:min-w-[240px] sm:flex-1" />
          {r.status === 'sent' && <button disabled={busy} onClick={() => update('accepted')} className="rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-forest-950">Accept</button>}
          <button disabled={busy} onClick={() => update('completed')} className="flex items-center gap-1.5 rounded-lg bg-forest-800 px-4 py-2 text-sm font-semibold text-white"><Users size={14} /> Mark completed</button>
          <button disabled={busy} onClick={() => update('declined')} className="rounded-lg px-3 py-2 text-sm text-muted hover:text-danger-700">Decline</button>
        </div>
      )}
    </Card>
  )
}
