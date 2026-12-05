import { useState } from 'react'
import { Loader2, ShieldCheck, UserPlus } from 'lucide-react'
import { api, useLive } from '../lib/api'
import { timeAgo } from '../lib/i18n'
import { StatStrip } from '../components/ui'
import { CATEGORY_LABEL, LANGUAGE_LABEL, AVAILABILITY_LABEL, STATUS_LABEL, STATUS_TONE, CONTACT_LABEL } from '../lib/volunteers'

// The one next step for each status keeps review simple and in order.
const NEXT_STEP = {
  applied: { action: 'review', label: 'Start review' },
  under_review: { action: 'verify', label: 'Mark verified', needsNote: 'Who checked ID and references, and how?' },
  verified: { action: 'train', label: 'Record training + agreement' },
  trained: { action: 'approve', label: 'Approve' },
  approved: { action: 'suspend', label: 'Suspend', needsNote: 'Reason for suspension', danger: true },
}
const FILTERS = [['open', 'Needs action'], ['approved', 'Approved'], ['closed', 'Closed'], ['all', 'All']]
const inFilter = (s, f) => f === 'all' || (f === 'open' ? ['applied', 'under_review', 'verified', 'trained'].includes(s) : f === 'approved' ? s === 'approved' : ['rejected', 'suspended'].includes(s))

export default function VolunteersAdmin() {
  const live = useLive('/admin/volunteers', ['volunteers'])
  const [filter, setFilter] = useState('open')
  const [openId, setOpenId] = useState(null)
  const d = live.data
  if (!d) return <Loader2 className="mx-auto animate-spin text-forest-700" />
  const list = d.volunteers.filter((v) => inFilter(v.status, filter))
  const current = d.volunteers.find((v) => v.id === (openId ?? list[0]?.id))
  const count = (f) => d.volunteers.filter((v) => inFilter(v.status, f)).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-forest-950 sm:text-4xl">Community Support Network</h1>
        <p className="mt-1 flex items-start gap-1.5 text-sm text-muted"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-forest-700" /> Volunteers are matched to organisations, never to women. They never see names, cases or shelter locations.</p>
      </div>
      <StatStrip items={[
        { label: 'Waiting for action', value: count('open') },
        { label: 'Approved volunteers', value: count('approved') },
        { label: 'Open opportunities', value: d.opportunities.filter((o) => o.status === 'open').length },
        { label: 'Active assignments', value: d.opportunities.reduce((n, o) => n + o.assigned.length, 0) },
      ]} />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section className="overflow-hidden rounded-xl border border-sand-200 bg-white">
          <div className="flex gap-1 overflow-x-auto border-b border-sand-200 p-2 text-sm">
            {FILTERS.map(([id, label]) => (
              <button key={id} onClick={() => { setFilter(id); setOpenId(null) }}
                className={`shrink-0 rounded-md px-3 py-1.5 font-medium ${filter === id ? 'bg-forest-100 text-forest-800' : 'text-muted hover:bg-sand-100'}`}>{label}</button>
            ))}
          </div>
          {list.length === 0 && <p className="px-5 py-8 text-center text-sm text-muted">Nothing here right now.</p>}
          <ul className="divide-y divide-sand-200">
            {list.map((v) => (
              <li key={v.id}>
                <button onClick={() => setOpenId(v.id)} className={`flex w-full items-center gap-3 px-4 py-3 text-left ${current?.id === v.id ? 'bg-forest-100/60' : 'hover:bg-sand-50'}`}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{v.name} <span className="font-normal text-muted">{v.id}</span></span>
                    <span className="block truncate text-xs text-muted">{v.categories.map((c) => CATEGORY_LABEL[c]).join(', ')} · {v.area}</span>
                  </span>
                  <span className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${STATUS_TONE[v.status]}`}>{STATUS_LABEL[v.status]}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {current && <Detail key={current.id} v={current} opportunities={d.opportunities} onChange={live.reload} />}
      </div>

      <Opportunities opportunities={d.opportunities} />
    </div>
  )
}

function Detail({ v, opportunities, onChange }) {
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const step = NEXT_STEP[v.status]

  async function act(action, n) {
    setBusy(true); setError('')
    try { await api(`/admin/volunteers/${v.id}/action`, { method: 'POST', body: { action, note: n || undefined } }); setNote(''); onChange() }
    catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  async function assign(oid) {
    setError('')
    try { await api(`/admin/volunteers/opportunities/${oid}/assign`, { method: 'POST', body: { volunteerId: v.id } }); onChange() }
    catch (e) { setError(e.message) }
  }
  const STEPS = ['under_review', 'verified', 'trained', 'approved']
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
        {['Reviewed', 'Verified in person', 'Safeguarding + agreement', 'Approved'].map((l, i) => (
          <li key={l} className={`rounded-md px-1 py-1.5 ${i <= reached ? 'bg-forest-100 font-semibold text-forest-800' : 'bg-sand-100 text-muted'}`}>{l}</li>
        ))}
      </ol>

      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-muted">Can help with</dt><dd>{v.categories.map((c) => CATEGORY_LABEL[c]).join(', ')}</dd></div>
        <div><dt className="text-xs text-muted">Languages</dt><dd>{v.languages.map((l) => LANGUAGE_LABEL[l]).join(', ')}</dd></div>
        <div><dt className="text-xs text-muted">Available</dt><dd>{AVAILABILITY_LABEL[v.availability]}</dd></div>
        <div><dt className="text-xs text-muted">Contact</dt><dd className="break-all">{v.email} · {v.phone}</dd></div>
        <div className="sm:col-span-2"><dt className="text-xs text-muted">Experience</dt><dd>{v.experience}</dd></div>
        {v.motivation && <div className="sm:col-span-2"><dt className="text-xs text-muted">Motivation</dt><dd>{v.motivation}</dd></div>}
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
          {v.status === 'verified' && <p className="text-sm text-muted">Record only after the volunteer has finished the safeguarding module and signed the confidentiality agreement (simulated in this prototype).</p>}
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

      {v.status === 'approved' && (
        <div className="mt-5 border-t border-sand-200 pt-4">
          <p className="text-sm font-semibold">Assign to an organisation’s opportunity</p>
          <ul className="mt-2 space-y-2">
            {opportunities.filter((o) => o.status === 'open').map((o) => {
              const mine = o.assigned.some((a) => a.volunteerId === v.id)
              return (
                <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-sand-100 px-3 py-2 text-sm">
                  <span className="min-w-0"><span className="font-medium">{o.title}</span><span className="block text-xs text-muted">{o.org} · {o.assigned.length}/{o.slots} places</span></span>
                  {mine ? <span className="text-xs font-semibold text-forest-700">Assigned</span>
                    : <button onClick={() => assign(o.id)} className="flex h-9 items-center gap-1.5 rounded-lg border border-sand-300 bg-white px-3 text-xs font-semibold hover:bg-sand-50"><UserPlus size={14} /> Assign</button>}
                </li>
              )
            })}
          </ul>
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-danger-700">{error}</p>}
    </section>
  )
}

function Opportunities({ opportunities }) {
  return (
    <section>
      <h2 className="text-sm font-semibold text-ink">Opportunities from organisations</h2>
      <div className="mt-2 overflow-x-auto rounded-xl border border-sand-200 bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-sand-50 text-left text-xs text-muted">
            <tr><th className="px-4 py-2.5 font-medium">Activity</th><th className="px-4 py-2.5 font-medium">Organisation</th><th className="px-4 py-2.5 font-medium">When</th><th className="px-4 py-2.5 font-medium">Contact with women</th><th className="px-4 py-2.5 font-medium">Places</th></tr>
          </thead>
          <tbody className="divide-y divide-sand-200">
            {opportunities.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3"><span className="font-medium">{o.title}</span><span className="block text-xs text-muted">{CATEGORY_LABEL[o.category]}</span></td>
                <td className="px-4 py-3">{o.org}</td>
                <td className="px-4 py-3">{o.schedule}<span className="block text-xs text-muted">{o.area}</span></td>
                <td className="px-4 py-3 text-muted">{CONTACT_LABEL[o.contact_level]}</td>
                <td className="px-4 py-3">{o.assigned.length} / {o.slots}{o.assigned.length > 0 && <span className="block text-xs text-muted">{o.assigned.map((a) => a.volunteer).join(', ')}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
