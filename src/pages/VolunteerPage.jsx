import { useEffect, useState } from 'react'
import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react'
import { api } from '../lib/api'
import { CATEGORY_LABEL, LANGUAGE_LABEL, AVAILABILITY_LABEL } from '../lib/volunteers'

const EMPTY = {
  name: '', email: '', phone: '', area: '', languages: [], categories: [], availability: '', experience: '', motivation: '',
  agreeVerification: false, agreeConfidentiality: false, agreeSafeguarding: false,
}
const input = 'mt-1 h-11 w-full rounded-lg border border-sand-300 bg-white px-3 text-[15px] outline-none focus:border-forest-700'

// Public page. Kept completely separate from the survivor app: nothing here links to the calendar cover.
export default function VolunteerPage() {
  const [opts, setOpts] = useState(null)
  const [f, setF] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ref, setRef] = useState(null)
  useEffect(() => { api('/volunteer/options').then(setOpts).catch(() => setError('Could not load the form. Please try again.')) }, [])

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const toggle = (k, v) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] })
  const ready = f.name && f.email && f.phone.length === 10 && f.area && f.languages.length && f.categories.length && f.availability
    && f.experience.trim().length >= 10 && f.agreeVerification && f.agreeConfidentiality && f.agreeSafeguarding

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try { const r = await api('/volunteer/apply', { method: 'POST', body: f }); setRef(r.reference) }
    catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <div className="min-h-full bg-sand-100">
      <header className="border-b border-sand-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
          <p className="text-lg font-bold">Mewcha <span className="font-normal text-muted">· Community Support Network</span></p>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <main>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Give your skills to women rebuilding their lives</h1>
          <p className="mt-3 max-w-2xl text-muted">
            Translators, trainers and mentors help women after the crisis: learning a skill, using a phone safely, preparing for a job.
            You work with a qualified organisation, at its place and under its supervision.
          </p>

          {ref ? (
            <div className="mt-8 rounded-xl border border-sand-200 bg-white p-6" role="status">
              <CheckCircle2 className="text-forest-700" />
              <p className="mt-3 text-lg font-semibold">Thank you. Your application {ref} is received.</p>
              <p className="mt-1 text-sm text-muted">
                Next: a programme lead reviews it, a partner organisation checks your ID and references in person, and you complete
                the safeguarding training and sign the confidentiality agreement. Only then can you be matched to an opportunity.
              </p>
            </div>
          ) : !opts ? (
            <div className="mt-8">{error ? <p role="alert" className="text-sm text-danger-700">{error}</p> : <Loader2 className="animate-spin text-muted" />}</div>
          ) : (
            <form onSubmit={submit} className="mt-8 space-y-6">
              <fieldset className="rounded-xl border border-sand-200 bg-white p-5">
                <legend className="px-1 text-sm font-semibold">About you</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-sm">Full name<input value={f.name} onChange={set('name')} autoComplete="name" className={input} /></label>
                  <label className="text-sm">Area
                    <select value={f.area} onChange={set('area')} className={input}>
                      <option value="">Choose…</option>
                      {opts.areas.map((a) => <option key={a}>{a}</option>)}
                    </select>
                  </label>
                  <label className="text-sm">Email<input type="email" value={f.email} onChange={set('email')} autoComplete="email" className={input} /></label>
                  <label className="text-sm">Phone<input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} inputMode="tel" placeholder="09…" autoComplete="tel" className={input} /></label>
                </div>
              </fieldset>

              <fieldset className="rounded-xl border border-sand-200 bg-white p-5">
                <legend className="px-1 text-sm font-semibold">How you can help</legend>
                <p className="text-sm text-muted">Choose one or more.</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {opts.categories.map((c) => (
                    <Check key={c} checked={f.categories.includes(c)} onChange={() => toggle('categories', c)}>{CATEGORY_LABEL[c]}</Check>
                  ))}
                </div>
                <p className="mt-5 text-sm font-medium">Languages you speak well</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {opts.languages.map((l) => (
                    <button type="button" key={l} onClick={() => toggle('languages', l)} aria-pressed={f.languages.includes(l)}
                      className={`h-10 rounded-full border px-4 text-sm ${f.languages.includes(l) ? 'border-forest-700 bg-forest-700 text-white' : 'border-sand-300 bg-white hover:bg-sand-100'}`}>
                      {LANGUAGE_LABEL[l]}
                    </button>
                  ))}
                </div>
                <label className="mt-5 block text-sm">When are you available?
                  <select value={f.availability} onChange={set('availability')} className={input}>
                    <option value="">Choose…</option>
                    {Object.entries(AVAILABILITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </label>
                <label className="mt-4 block text-sm">Your experience
                  <textarea value={f.experience} onChange={set('experience')} rows={3} maxLength={800} placeholder="What you do, for how long, and anything relevant."
                    className="mt-1 w-full rounded-lg border border-sand-300 bg-white px-3 py-2.5 text-[15px] outline-none focus:border-forest-700" />
                </label>
                <label className="mt-4 block text-sm">Why do you want to volunteer? <span className="text-muted">(optional)</span>
                  <textarea value={f.motivation} onChange={set('motivation')} rows={2} maxLength={600}
                    className="mt-1 w-full rounded-lg border border-sand-300 bg-white px-3 py-2.5 text-[15px] outline-none focus:border-forest-700" />
                </label>
              </fieldset>

              <fieldset className="rounded-xl border border-sand-200 bg-white p-5">
                <legend className="px-1 text-sm font-semibold">Your commitments</legend>
                <div className="space-y-2">
                  <Check checked={f.agreeVerification} onChange={() => setF({ ...f, agreeVerification: !f.agreeVerification })}>
                    A partner organisation may check my ID and references in person before I am accepted.
                  </Check>
                  <Check checked={f.agreeSafeguarding} onChange={() => setF({ ...f, agreeSafeguarding: !f.agreeSafeguarding })}>
                    I will complete the safeguarding training before any assignment, and follow the organisation’s rules.
                  </Check>
                  <Check checked={f.agreeConfidentiality} onChange={() => setF({ ...f, agreeConfidentiality: !f.agreeConfidentiality })}>
                    I will keep confidential anything I learn, and never try to find, contact or identify a woman outside an organised session.
                  </Check>
                </div>
              </fieldset>

              {error && <p role="alert" className="text-sm text-danger-700">{error}</p>}
              <button disabled={!ready || busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-forest-700 font-semibold text-white disabled:opacity-40 sm:w-auto sm:px-8">
                {busy && <Loader2 size={16} className="animate-spin" />} Send application
              </button>
            </form>
          )}
        </main>

        <aside className="space-y-4 lg:pt-2">
          <div className="rounded-xl border border-sand-200 bg-white p-5">
            <p className="flex items-center gap-2 font-semibold"><ShieldCheck size={18} className="text-forest-700" /> How we keep women safe</p>
            <ul className="mt-3 space-y-2.5 text-sm text-muted">
              <li>Volunteers never receive names, case details, phone numbers or shelter locations.</li>
              <li>You are matched to an organisation’s activity, never to a person.</li>
              <li>Sessions happen at the organisation, with its staff present. No private contact.</li>
              <li>Legal help, counselling, medical care and shelters stay with qualified professionals.</li>
              <li>Every step is checked: review, in-person verification, safeguarding training, then approval.</li>
            </ul>
          </div>
          <p className="px-1 text-xs text-muted">Prototype with fictional organisations. No partnership is implied.</p>
        </aside>
      </div>
    </div>
  )
}

function Check({ checked, onChange, children }) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm ${checked ? 'border-forest-700 bg-forest-100/50' : 'border-sand-200 hover:bg-sand-50'}`}>
      <input type="checkbox" checked={checked} onChange={onChange} className="mt-0.5 h-4 w-4 shrink-0 accent-[#1f5fb8]" />
      <span>{children}</span>
    </label>
  )
}
