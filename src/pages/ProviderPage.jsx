import { useState } from 'react'
import { LogOut, ShieldCheck, Clock, Users, Loader2, EyeOff } from 'lucide-react'
import { api, useLive } from '../lib/api'
import { timeAgo } from '../lib/i18n'
import { Card, StatStrip } from '../components/ui'
import ServiceDetailsForm from '../components/ServiceDetailsForm'
import { detailsFromFacts, detailsToBody } from '../lib/matching'

const NEED = { health: 'Health', psychosocial: 'Counselling', legal: 'Legal', safety: 'Safety', livelihood: 'Livelihood', children: 'Children' }
const URGENCY = { high: ['Urgent', 'bg-danger-600 text-white'], medium: ['This week', 'bg-gold-100 text-gold-600'], low: ['When possible', 'bg-forest-100 text-forest-700'] }
const STATUS = { sent: ['New', 'bg-clay-600 text-white'], accepted: ['Accepted', 'bg-gold-100 text-gold-600'], completed: ['Completed', 'bg-forest-700 text-white'], declined: ['Declined', 'bg-sand-200 text-muted'] }

// One-Stop Centres, legal aid, clinics and counsellors see ONLY referrals sent to them,
// and ONLY the summary the survivor agreed to share. They report back so nothing gets lost.
export default function ProviderPage({ me, logout }) {
  const { data } = useLive('/provider/referrals', ['referrals', 'services'])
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
        {service.facts
          ? <ServiceDetails facts={service.facts} isShelter={service.type === 'shelter'} />
          : <p role="alert" className="rounded-xl bg-danger-100 px-4 py-3 text-sm text-danger-700">Service details were not returned by the server, so they can't be shown or edited. Referrals below are unaffected. Reload the page; if it persists, the API may be out of date.</p>}
        <StatStrip items={[['New', counts.sent ?? 0], ['Accepted', counts.accepted ?? 0], ['Completed', counts.completed ?? 0], ['Declined', counts.declined ?? 0]].map(([label, value]) => ({ label, value }))} />
        <p className="flex items-start gap-2 rounded-xl bg-forest-100/70 px-4 py-3 text-sm text-forest-800">
          <EyeOff size={16} className="mt-0.5 shrink-0" /> You only see what she agreed to share with your service. Her answers, the abuser's details and her location stay with her caseworker.
        </p>
        {referrals.length === 0 && <Card className="p-8 text-center text-sm text-muted">No referrals yet.</Card>}
        {referrals.map((r) => <ReferralCard key={r.id} r={r} isShelter={service.type === 'shelter'} />)}
      </div>
    </div>
  )
}

function ReferralCard({ r, isShelter }) {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const update = async (status) => {
    setBusy(true); setError('')
    try { await api(`/provider/referrals/${r.id}`, { method: 'POST', body: { status, ...(note ? { note } : {}) } }); setNote('') } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const [uLabel, uTone] = URGENCY[r.urgency]
  const [sLabel, sTone] = isShelter && r.status === 'completed' ? ['Arrived', STATUS.completed[1]] : STATUS[r.status]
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
      {isShelter && open && <p className="mt-2 text-xs text-muted">Accepting means you are willing to receive her. It does not record that she has arrived: the caseworker does that.</p>}
      {open && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-sand-200 pt-4">
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder={r.status === 'accepted' && !isShelter ? 'Confirm what she received (required to complete)' : 'Your response to the caseworker (optional)'}
            className="w-full rounded-lg border border-sand-300 px-3 py-2 text-sm outline-none focus:border-forest-600 sm:w-auto sm:min-w-[240px] sm:flex-1" />
          {r.status === 'sent' && <button disabled={busy} onClick={() => update('accepted')} className="rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-forest-950">Accept</button>}
          {r.status === 'accepted' && !isShelter && <button disabled={busy || !note.trim()} onClick={() => update('completed')} className="flex disabled:opacity-40 items-center gap-1.5 rounded-lg bg-forest-800 px-4 py-2 text-sm font-semibold text-white"><Users size={14} /> Mark completed</button>}
          <button disabled={busy} onClick={() => update('declined')} className="rounded-lg px-3 py-2 text-sm text-muted hover:text-danger-700">Decline</button>
          {error && <p role="alert" className="w-full text-sm text-danger-700">{error}</p>}
        </div>
      )}
    </Card>
  )
}

// The organisation keeps its own matching details current. Caseworkers see "not stated" as unknown.
function ServiceDetails({ facts, isShelter }) {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(() => detailsFromFacts(facts))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const avail = facts.accepting === true ? ['Accepting referrals', 'text-forest-700'] : facts.accepting === false ? ['Not accepting referrals', 'text-danger-700'] : ['Availability not stated', 'text-gold-600']
  async function save() {
    setBusy(true); setMsg('')
    const body = detailsToBody(value)
    if (isShelter) delete body.accepting
    try { await api('/provider/service', { method: 'PATCH', body }); setMsg('Saved. Caseworkers see the update now.'); setOpen(false) }
    catch (e) { setMsg(e.message) } finally { setBusy(false) }
  }
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold" data-testid="service-details">Your service details</p>
          <p className="text-xs text-muted">Used to match women to your service. <span className={`font-semibold ${avail[1]}`}>{avail[0]}</span></p>
        </div>
        <button onClick={() => { setValue(detailsFromFacts(facts)); setOpen((x) => !x) }} className="h-9 rounded-lg border border-sand-300 px-3 text-sm font-semibold hover:bg-sand-100">{open ? 'Close' : 'Update services and availability'}</button>
      </div>
      {open && <div className="mt-4 border-t border-sand-200 pt-4"><ServiceDetailsForm value={value} onChange={setValue} onSubmit={save} busy={busy} submitLabel="Save details" hideAvailability={isShelter} /></div>}
      {msg && <p role="status" className="mt-2 text-sm text-forest-700">{msg}</p>}
    </Card>
  )
}
