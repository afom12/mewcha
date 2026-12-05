import { Loader2 } from 'lucide-react'
import { NEED_LABEL, AREAS, LANGUAGES } from '../lib/matching'

const TRI = [['', 'Not stated'], ['yes', 'Yes'], ['no', 'No']]

export default function ServiceDetailsForm({ value, onChange, onSubmit, submitLabel, busy, hideAvailability }) {
  const set = (k, v) => onChange({ ...value, [k]: v })
  const toggle = (k, v) => set(k, value[k].includes(v) ? value[k].filter((x) => x !== v) : [...value[k], v])
  const chip = (on) => `h-8 rounded-full border px-3 text-xs ${on ? 'border-forest-700 bg-forest-700 text-white' : 'border-sand-300 bg-white hover:bg-sand-100'}`
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit() }} className="space-y-4 text-sm">
      <div>
        <p className="font-medium">Services offered</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {Object.entries(NEED_LABEL).map(([k, l]) => <button type="button" key={k} aria-pressed={value.offers.includes(k)} onClick={() => toggle('offers', k)} className={chip(value.offers.includes(k))}>{l}</button>)}
        </div>
      </div>
      <div>
        <p className="font-medium">Areas you serve <span className="font-normal text-muted">(none = not stated)</span></p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {['All Addis Ababa', ...AREAS].map((a) => <button type="button" key={a} aria-pressed={value.coverage.includes(a)} onClick={() => toggle('coverage', a)} className={chip(value.coverage.includes(a))}>{a}</button>)}
        </div>
      </div>
      <div>
        <p className="font-medium">Languages</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {LANGUAGES.map((l) => <button type="button" key={l} aria-pressed={value.languages.includes(l)} onClick={() => toggle('languages', l)} className={chip(value.languages.includes(l))}>{l}</button>)}
        </div>
      </div>
      <label className="block">Eligibility <span className="text-muted">(who you can serve)</span>
        <input value={value.eligibility} onChange={(e) => set('eligibility', e.target.value)} maxLength={200} placeholder="e.g. Women 18+, no ID needed"
          className="mt-1 h-10 w-full rounded-lg border border-sand-300 bg-white px-3 outline-none focus:border-forest-700" />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">Women with children
          <select value={value.acceptsChildren} onChange={(e) => set('acceptsChildren', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-sand-300 bg-white px-2">
            {TRI.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        {!hideAvailability && (
          <label className="block">Accepting new referrals
            <select value={value.accepting} onChange={(e) => set('accepting', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-sand-300 bg-white px-2">
              {TRI.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        )}
      </div>
      <label className="block">Short description
        <textarea value={value.description} onChange={(e) => set('description', e.target.value)} rows={2} maxLength={300}
          className="mt-1 w-full rounded-lg border border-sand-300 bg-white px-3 py-2 outline-none focus:border-forest-700" />
      </label>
      <button disabled={busy || !value.offers.length} className="flex h-10 items-center gap-2 rounded-lg bg-forest-700 px-4 font-semibold text-white disabled:opacity-40">
        {busy && <Loader2 size={14} className="animate-spin" />} {submitLabel}
      </button>
    </form>
  )
}
