import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { api, useLive } from '../lib/api'
import { timeAgo } from '../lib/i18n'
import { StatStrip, LoadState, StaleNotice } from '../components/ui'
import { ACCOMMODATION_LABEL, AVAILABILITY_LABEL, STATUS_LABEL, STATUS_TONE } from '../lib/volunteers'

// The one next step for each status keeps review simple and in order.
const NEXT_STEP = {
  pending: { action: 'start_review', label: 'Start review' },
  under_review: { action: 'request_verification', label: 'Request verification' },
  verification_required: { action: 'record_verification', label: 'Record verification', needsNote: 'Who recorded identity, reference and accommodation verification, and how?' },
  training_required: { action: 'approve', label: 'Record training and approve', needsNote: 'Record of safeguarding training and confidentiality agreement' },
  approved: { action: 'suspend', label: 'Suspend', needsNote: 'Reason for suspension', danger: true },
}
const WAITING = ['pending', 'under_review', 'verification_required', 'training_required']
const FILTERS = [['open', 'Needs action'], ['approved', 'Approved'], ['closed', 'Closed'], ['all', 'All']]
const inFilter = (s, f) => f === 'all' || (f === 'open' ? WAITING.includes(s) : f === 'approved' ? s === 'approved' : ['rejected', 'suspended'].includes(s))

export default function VolunteersAdmin() {
  const live = useLive('/admin/volunteers', ['volunteers'])
  const [filter, setFilter] = useState('open')
  const [openId, setOpenId] = useState(null)
  const d = live.data
  if (!d) return <LoadState live={live} />
  const list = d.volunteers.filter((v) => inFilter(v.status, filter))
  const current = d.volunteers.find((v) => v.id === (openId ?? list[0]?.id))
  const count = (f) => d.volunteers.filter((v) => inFilter(v.status, f)).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-forest-950 sm:text-4xl">Temporary emergency hosts</h1>
        <p className="mt-1 flex items-start gap-1.5 text-sm text-muted"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-forest-700" /> Applying never approves anyone. Hosts have no login and see no cases. Verification and training here are recorded steps in a prototype, not real checks.</p>
      </div>
      <StaleNotice live={live} />
      <StatStrip items={[
        { label: 'Waiting for action', value: count('open') },
        { label: 'Approved hosts', value: count('approved') },
        { label: 'In a placement', value: d.volunteers.filter((v) => v.inPlacement).length },
        { label: 'Not accepted or suspended', value: count('closed') },
      ]} />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section className="overflow-hidden rounded-xl border border-sand-200 bg-white">
          <div className="flex gap-1 overflow-x-auto border-b border-sand-200 p-2 text-sm">
            {FILTERS.map(([id, label]) => (
              <button key={id} onClick={() => { setFilter(id); setOpenId(null) }}
                className={`shrink-0 rounded-md px-3 py-1.5 font-medium ${filter === id ? 'bg-forest-100 text-forest-800' : 'text-muted hover:bg-sand-100'}`}>{label}</button>
            ))}
          </div>
          {list.length === 0 && <p className="px-5 py-8 text-center text-sm text-muted">{d.volunteers.length === 0 ? 'No host applications yet. They appear here when someone applies at /volunteer.' : 'Nothing here right now.'}</p>}
          <ul className="divide-y divide-sand-200">
            {list.map((v) => (
              <li key={v.id}>
                <button onClick={() => setOpenId(v.id)} className={`flex w-full items-center gap-3 px-4 py-3 text-left ${current?.id === v.id ? 'bg-forest-100/60' : 'hover:bg-sand-50'}`}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{v.name} <span className="font-normal text-muted">{v.id}</span></span>
                    <span className="block truncate text-xs text-muted">{ACCOMMODATION_LABEL[v.accommodationType]} · {v.area}</span>
                  </span>
                  <span className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${STATUS_TONE[v.status]}`}>{STATUS_LABEL[v.status]}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {current && <Detail key={current.id} v={current} onChange={live.reload} />}
      </div>
    </div>
  )
}

function Detail({ v, onChange }) {
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const step = NEXT_STEP[v.status]

  async function act(action, n) {
    setBusy(true); setError('')
    try { await api(`/admin/volunteers/${v.id}/action`, { method: 'POST', body: { action, note: n || undefined } }); setNote(''); onChange() }
    catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const STEPS = ['under_review', 'verification_required', 'training_required', 'approved']
  const reached = STEPS.indexOf(v.status)

  return (
    <section className="rounded-xl border border-sand-200 bg-white p-5" data-testid="volunteer-detail">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-lg font-semibold">{v.name}</p>
          <p className="text-sm text-muted">{v.area} · applied {timeAgo(v.createdAt)}</p>
        </div>
        <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${STATUS_TONE[v.status]}`}>{STATUS_LABEL[v.status]}</span>
      </div>

      <ol className="mt-4 grid grid-cols-4 gap-1 text-center text-[11px]">
        {['Under review', 'Verification', 'Training', 'Approved'].map((l, i) => (
          <li key={l} className={`rounded-md px-1 py-1.5 ${i <= reached ? 'bg-forest-100 font-semibold text-forest-800' : 'bg-sand-100 text-muted'}`}>{l}</li>
        ))}
      </ol>

      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-muted">Accommodation</dt><dd>{ACCOMMODATION_LABEL[v.accommodationType]} · {v.privateSpace ? 'private and suitable' : <b className="text-danger-700">not private</b>}</dd></div>
        <div><dt className="text-xs text-muted">Capacity</dt><dd>{v.capacity} · {v.acceptsChildren ? 'children can stay' : 'no children'}</dd></div>
        <div><dt className="text-xs text-muted">General area</dt><dd>{v.generalArea}, {v.area}</dd></div>
        <div><dt className="text-xs text-muted">Available</dt><dd>{AVAILABILITY_LABEL[v.availability]}</dd></div>
        <div><dt className="text-xs text-muted">Household</dt><dd>{v.household.adults} adults, {v.household.children} children · {v.household.adultMen ? 'adult men live there' : 'no adult men'}</dd></div>
        <div><dt className="text-xs text-muted">Contact</dt><dd className="break-all">{v.email} · {v.phone}</dd></div>
        {v.references.map((r, i) => <div key={i}><dt className="text-xs text-muted">Reference {i + 1}</dt><dd>{r.name} ({r.relationship}) · {r.phone}</dd></div>)}
        {v.safeguardingNote && <div className="sm:col-span-2"><dt className="text-xs text-muted">Safeguarding information</dt><dd>{v.safeguardingNote}</dd></div>}
        {v.experience && <div className="sm:col-span-2"><dt className="text-xs text-muted">Hosting experience</dt><dd>{v.experience}</dd></div>}
        {v.verificationNote && <div className="sm:col-span-2"><dt className="text-xs text-muted">Verification</dt><dd>{v.verificationNote} <span className="text-muted">({v.verifiedBy})</span></dd></div>}
        {v.decisionNote && <div className="sm:col-span-2"><dt className="text-xs text-muted">Decision note</dt><dd>{v.decisionNote}</dd></div>}
      </dl>

      {step && (
        <div className="mt-5 border-t border-sand-200 pt-4">
          {step.needsNote && (
            <label className="block text-sm">{step.needsNote}
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300}
                className="mt-1 h-11 w-full rounded-lg border border-sand-300 px-3 text-[15px] outline-none focus:border-forest-700" />
            </label>
          )}
          {v.status === 'training_required' && <p className="text-sm text-muted">Record only after safeguarding training is finished and the confidentiality agreement signed (simulated in this prototype).</p>}
          {v.status === 'approved' && v.inPlacement && <p className="text-sm text-danger-700">This host has an open placement. Suspending flags it for the caseworker, who must arrange a move.</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button disabled={busy || (step.needsNote && !note.trim())} onClick={() => act(step.action, note)}
              className={`h-10 rounded-lg px-4 text-sm font-semibold text-white disabled:opacity-40 ${step.danger ? 'bg-danger-600 hover:bg-danger-700' : 'bg-forest-700 hover:bg-forest-800'}`}>{step.label}</button>
            {v.status !== 'approved' && (
              <button disabled={busy || !note.trim()} onClick={() => act('reject', note)} title={note.trim() ? '' : 'Add a note first'}
                className="h-10 rounded-lg border border-sand-300 px-4 text-sm font-semibold text-muted hover:text-danger-700 disabled:opacity-40">Not accept</button>
            )}
          </div>
          {v.status !== 'approved' && !step.needsNote && (
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (required to not accept)" maxLength={300}
              className="mt-2 h-10 w-full rounded-lg border border-sand-300 px-3 text-sm outline-none focus:border-forest-700" />
          )}
        </div>
      )}

      {error && <p role="alert" className="mt-3 text-sm text-danger-700">{error}</p>}
    </section>
  )
}
