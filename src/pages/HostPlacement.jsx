import { useState } from 'react'
import { BedSingle } from 'lucide-react'
import { api, useLive } from '../lib/api'
import { ACCOMMODATION_LABEL, AVAILABILITY_LABEL } from '../lib/volunteers'

const STATUS = { planned: 'Planned', active: 'Staying now', transitioned: 'Moved to provider', ended: 'Ended' }
const EMPTY = { hostId: '', people: 1, withChildren: false, suitabilityNote: '', transitionPlan: '', reviewInDays: 3, survivorAgreed: false }
const field = 'mt-1 w-full rounded-lg border border-sand-300 bg-white px-2 py-2 text-sm'
const date = (ts) => new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

// Temporary emergency hosting inside the case: a bridge to a shelter or qualified organisation.
export default function HostPlacement({ c }) {
  const open = c.placements.find((p) => p.contact)
  const [form, setForm] = useState(null)
  return (
    <div className="min-w-0 rounded-xl border border-sand-200 p-3.5 sm:col-span-2" data-testid="host-placement">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[13px] font-semibold"><BedSingle size={14} /> Temporary host <span className="font-normal text-muted">· short bridge to a qualified provider</span></p>
        {!open && !c.shelter && c.status !== 'independent' && !form && (
          <button onClick={() => setForm(EMPTY)} className="rounded-lg border border-forest-700 px-3 py-1.5 text-xs font-semibold text-forest-800 hover:bg-forest-100">View approved hosts</button>
        )}
      </div>
      {c.placements.length === 0 && !form && <p className="mt-1.5 text-[13px] text-muted">{c.shelter ? 'She has a safe house; no temporary host is needed.' : 'No temporary placement recorded.'}</p>}
      <ul className="mt-2 space-y-2">
        {c.placements.map((p) => <Placement key={p.id} caseId={c.id} p={p} />)}
      </ul>
      {form && !open && <NewPlacement caseId={c.id} form={form} setForm={setForm} />}
    </div>
  )
}

function NewPlacement({ caseId, form, setForm }) {
  const live = useLive('/cw/hosts', ['volunteers', 'cases'])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm({ ...form, [k]: v })
  const hosts = live.data
  if (!hosts) return <p className="mt-2 text-[13px] text-muted">{live.error ? `Could not load hosts: ${live.error.message}` : 'Loading approved hosts…'}</p>
  const host = hosts.find((h) => h.id === form.hostId && h.free)
  const ready = host && form.survivorAgreed && form.suitabilityNote.trim().length >= 10 && form.transitionPlan.trim().length >= 10

  async function save() {
    setBusy(true); setError('')
    try {
      await api(`/cw/cases/${caseId}/placements`, { method: 'POST', body: { ...form, people: Number(form.people), reviewInDays: Number(form.reviewInDays) } })
      setForm(null)
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="mt-3 space-y-3 rounded-lg bg-sand-50 p-3 text-[13px]">
      {hosts.length === 0 && <p className="text-muted">No approved hosts yet.</p>}
      <ul className="space-y-1.5">
        {hosts.map((h) => (
          <li key={h.id}>
            <label className={`flex items-start gap-2 rounded-lg border bg-white px-3 py-2 ${h.free ? 'cursor-pointer' : 'opacity-50'} ${form.hostId === h.id ? 'border-forest-700' : 'border-sand-200'}`}>
              <input type="radio" name="host" disabled={!h.free} checked={form.hostId === h.id} onChange={() => set('hostId', h.id)} className="mt-1" />
              <span className="min-w-0">
                <b>{h.generalArea}, {h.area}</b> · {ACCOMMODATION_LABEL[h.accommodationType]}
                <span className="block text-xs text-muted">Up to {h.capacity} · {h.acceptsChildren ? 'children can stay' : 'no children'} · {h.adultMenInHome ? 'adult men in the home' : 'no adult men'} · {AVAILABILITY_LABEL[h.availability]}{h.free ? '' : ' · already in a placement'}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      {host && (
        <>
          <div className="grid gap-2 sm:grid-cols-3">
            <label>People staying<input type="number" min={1} max={host.capacity} value={form.people} onChange={(e) => set('people', e.target.value)} className={field} /></label>
            <label>Review within (days)<input type="number" min={1} max={14} value={form.reviewInDays} onChange={(e) => set('reviewInDays', e.target.value)} className={field} /></label>
            <label className="flex items-end gap-2 pb-2"><input type="checkbox" checked={form.withChildren} onChange={(e) => set('withChildren', e.target.checked)} /> Children with her</label>
          </div>
          <label className="block">Why this host is suitable<textarea rows={2} maxLength={400} value={form.suitabilityNote} onChange={(e) => set('suitabilityNote', e.target.value)} className={field} /></label>
          <label className="block">Transition plan (which provider, next step)<textarea rows={2} maxLength={400} value={form.transitionPlan} onChange={(e) => set('transitionPlan', e.target.value)} className={field} /></label>
          <label className="flex items-start gap-2"><input type="checkbox" checked={form.survivorAgreed} onChange={(e) => set('survivorAgreed', e.target.checked)} className="mt-0.5" /> I explained temporary hosting to her and she agrees.</label>
        </>
      )}
      {error && <p role="alert" className="text-danger-700">{error}</p>}
      <div className="flex gap-2">
        <button disabled={!ready || busy} onClick={save} className="rounded-lg bg-forest-800 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">Record placement</button>
        <button onClick={() => setForm(null)} className="rounded-lg px-3 py-2 text-xs text-muted">Cancel</button>
      </div>
    </div>
  )
}

function Placement({ caseId, p }) {
  const [note, setNote] = useState('')
  const [days, setDays] = useState(3)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function act(action) {
    setBusy(true); setError('')
    try {
      await api(`/cw/cases/${caseId}/placements/${p.id}`, { method: 'POST', body: { action, note, ...(action === 'review' ? { reviewInDays: Number(days) } : {}) } })
      setNote('')
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const button = 'rounded-lg border border-sand-300 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-40'
  const off = busy || note.trim().length < 5
  return (
    <li className="rounded-lg bg-sand-50 px-3 py-2 text-[13px]">
      <p><b>{STATUS[p.status]}</b> · {ACCOMMODATION_LABEL[p.accommodationType]}, {p.area} · {p.people} {p.people === 1 ? 'person' : 'people'}</p>
      {p.contact && (
        <>
          {p.hostSuspended && <p role="alert" className="mt-1 font-semibold text-danger-700">This host is no longer approved. Arrange a move now.</p>}
          <p className="text-xs">Host contact (this case only): {p.contact.name} · {p.contact.phone}</p>
          <p className="text-xs text-muted">Review due {date(p.reviewAt)}</p>
        </>
      )}
      <p className="text-xs text-muted">Plan: {p.transitionPlan}</p>
      {p.status === 'active' && <p className="text-xs">{p.nextConfirmed ? 'A provider has accepted the next placement.' : 'Next placement not confirmed: a provider must accept a referral that includes safety.'}</p>}
      {p.status === 'ended' && !p.nextConfirmed && <p role="alert" className="text-xs font-semibold text-danger-700">Ended with no confirmed next placement. Follow up with her.</p>}
      {p.lastNote && <p className="text-xs text-muted">Latest: {p.lastNote}</p>}
      {p.contact && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Note for this step (required)" className="min-w-[180px] flex-1 rounded-lg border border-sand-300 px-2 py-1.5 text-xs" />
          {p.status === 'planned' && <button disabled={off || p.hostSuspended} onClick={() => act('start')} className={button}>Stay started</button>}
          <input type="number" min={1} max={14} value={days} onChange={(e) => setDays(e.target.value)} aria-label="Days until next review" className="w-14 rounded-lg border border-sand-300 px-2 py-1.5 text-xs" />
          <button disabled={off} onClick={() => act('review')} className={button}>Record review</button>
          {p.status === 'active' && <button disabled={off} onClick={() => act('transition')} className={button}>Moved to provider</button>}
          <button disabled={off} onClick={() => act('end')} className={button}>End</button>
        </div>
      )}
      {error && <p role="alert" className="mt-1 text-xs text-danger-700">{error}</p>}
    </li>
  )
}
