import { useEffect, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, ChevronDown, Loader2, Lock, Send, ShieldCheck } from 'lucide-react'
import { api } from '../lib/api'
import { ACCOMMODATION_LABEL, AVAILABILITY_LABEL } from '../lib/volunteers'
import { COMMITMENTS, emptyApplication, toPayload, validateApplication } from '../lib/hostApplication'

const control = 'mt-1.5 w-full rounded-xl border bg-white px-3.5 text-base text-ink outline-none transition-colors focus:border-forest-700 focus:ring-4 focus:ring-forest-200'
const border = (error) => (error ? 'border-danger-600' : 'border-sand-300 hover:border-sand-400')

// Public page. Kept completely separate from the survivor app: nothing here links to the calendar cover.
export default function VolunteerPage() {
  const [opts, setOpts] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [f, setF] = useState(emptyApplication)
  const [touched, setTouched] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ref, setRef] = useState(null)
  const sending = useRef(false)
  useEffect(() => {
    api('/volunteer/options').then((o) => { setOpts(o); setLoadError('') }).catch(() => setLoadError('Could not load the form.'))
  }, [attempt])

  const errors = validateApplication(f)
  const messages = {}
  for (const e of errors) messages[e.id] ??= e.message
  const ready = errors.length === 0

  const set = (k, v) => setF((old) => ({ ...old, [k]: v }))
  const setReference = (i, k, v) => setF((old) => ({ ...old, references: old.references.map((r, j) => (j === i ? { ...r, [k]: v } : r)) }))
  const touch = (id) => setTouched((t) => ({ ...t, [id]: true }))
  // Errors appear once a field has been left, so nobody is scolded before typing.
  const shown = (id) => (touched[id] ? messages[id] : undefined)
  const goTo = (id) => { touch(id); document.getElementById(id)?.focus() }
  const bind = (id, value, onChange) => ({
    id, value, onChange: (e) => onChange(e.target.value), onBlur: () => touch(id), required: true,
    'aria-invalid': !!shown(id), 'aria-describedby': shown(id) ? `${id}-error` : undefined,
  })

  async function submit(e) {
    e.preventDefault()
    if (!ready || sending.current) return
    sending.current = true
    setBusy(true); setError('')
    try {
      const r = await api('/volunteer/apply', { method: 'POST', body: toPayload(f) })
      setRef(r.reference)
      window.scrollTo?.({ top: 0 })
    } catch (err) {
      setError(err.status === 429 ? 'Too many applications were sent from this connection. Please try again in an hour.'
        : err.status ? err.message : 'We could not reach the server. Check your connection and try again. Your answers are still here.')
    } finally { sending.current = false; setBusy(false) }
  }

  const text = (id, label, value, onChange, props = {}) => {
    const { hint, className, ...rest } = props
    return (
      <Field id={id} label={label} hint={hint} error={shown(id)} className={className}>
        <input {...bind(id, value, onChange)} {...rest} className={`${control} h-12 ${border(shown(id))}`} />
      </Field>
    )
  }
  const select = (id, label, choices, className) => (
    <Field id={id} label={label} error={shown(id)} className={className}>
      <span className="relative block">
        <select {...bind(id, f[id], (v) => set(id, v))} className={`${control} h-12 appearance-none pr-10 ${border(shown(id))} ${f[id] ? '' : 'text-muted'}`}>
          <option value="">Choose…</option>
          {choices.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <ChevronDown size={18} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 mt-[3px] -translate-y-1/2 text-muted" />
      </span>
    </Field>
  )
  const YES_NO = [['yes', 'Yes'], ['no', 'No']]
  const optional = (id, label, hint) => (
    <Field id={id} label={label} hint={hint} optional className="sm:col-span-2">
      <textarea id={id} value={f[id]} onChange={(e) => set(id, e.target.value)} rows={3} maxLength={500} className={`${control} py-3 ${border()}`} />
    </Field>
  )

  return (
    <div className="min-h-full bg-sand-100">
      <header className="border-b border-sand-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <p className="text-lg font-bold">Mewcha <span className="font-normal text-muted">· Temporary emergency hosts</span></p>
        </div>
      </header>

      <div className="border-b border-forest-200 bg-forest-100">
        <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
          <h1 className="font-display text-3xl text-forest-950 sm:text-4xl">Offer a safe place for a few days</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink">
            Some women need somewhere safe tonight, while a caseworker arranges a place with an established shelter or qualified
            organisation. A temporary host gives that short bridge. You are not asked to be a caregiver, caseworker or counsellor.
          </p>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-6 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        <main className="min-w-0">
          {ref ? (
            <div className="rounded-2xl border border-forest-200 bg-white p-8 text-center" role="status">
              <CheckCircle2 size={48} className="mx-auto text-forest-700" />
              <p className="mt-4 text-2xl font-bold">Thank you. Your application is received.</p>
              <p className="mt-3 inline-block rounded-lg bg-forest-100 px-4 py-2 text-sm">Your reference: <b className="font-mono text-base">{ref}</b></p>
              <p className="mx-auto mt-4 max-w-md leading-relaxed text-muted">
                You are not yet an approved host. Staff review the application, verify your identity, references and accommodation,
                and you complete safeguarding training. Only after approval can a caseworker consider you for a placement.
              </p>
            </div>
          ) : !opts ? (
            loadError ? (
              <div role="alert" className="rounded-2xl border border-sand-200 bg-white p-6">
                <p className="font-semibold text-danger-700">{loadError}</p>
                <button onClick={() => { setLoadError(''); setAttempt((n) => n + 1) }} className="mt-3 h-10 rounded-lg border border-sand-300 px-4 text-sm font-semibold hover:bg-sand-100">Try again</button>
              </div>
            ) : <Loader2 className="mx-auto animate-spin text-muted" aria-label="Loading" />
          ) : (
            <form onSubmit={submit} noValidate className="space-y-6">
              <p className="flex items-start gap-2.5 rounded-xl border border-forest-200 bg-white px-4 py-3 text-sm leading-relaxed">
                <Lock size={18} className="mt-0.5 shrink-0 text-forest-700" />
                <span>Applying never gives you information about any survivor or case. Your details are seen only by authorised staff. Everything is required unless it is marked <Optional />.</span>
              </p>

              <Section step="1" title="About you">
                {text('name', 'Full name', f.name, (v) => set('name', v), { autoComplete: 'name', maxLength: 80 })}
                {text('email', 'Email', f.email, (v) => set('email', v), { type: 'email', autoComplete: 'email', maxLength: 120 })}
                {text('phone', 'Phone', f.phone, (v) => set('phone', v), { type: 'tel', autoComplete: 'tel', maxLength: 20, placeholder: '09…' })}
                {select('area', 'Sub-city', opts.areas.map((a) => [a, a]))}
                {text('generalArea', 'General area', f.generalArea, (v) => set('generalArea', v), { maxLength: 60, className: 'sm:col-span-2', hint: 'Neighbourhood or landmark only. No house number or street address.' })}
              </Section>

              <Section step="2" title="The accommodation">
                {select('accommodationType', 'Type', opts.accommodationTypes.map((t) => [t, ACCOMMODATION_LABEL[t]]))}
                {select('privateSpace', 'Is it private and suitable for temporary hosting?', YES_NO)}
                {text('capacity', 'How many people can stay?', f.capacity, (v) => set('capacity', v), { type: 'number', inputMode: 'numeric', min: 1, max: 6, hint: 'From 1 to 6.' })}
                {select('acceptsChildren', 'Can she bring children?', YES_NO)}
                {select('availability', 'Availability', opts.availability.map((a) => [a, AVAILABILITY_LABEL[a]]), 'sm:col-span-2')}
              </Section>

              <Section step="3" title="Your household" intro="This helps a caseworker judge whether a stay would be safe and suitable.">
                {text('adults', 'Adults living there, including you', f.adults, (v) => set('adults', v), { type: 'number', inputMode: 'numeric', min: 1, max: 15 })}
                {text('children', 'Children living there', f.children, (v) => set('children', v), { type: 'number', inputMode: 'numeric', min: 0, max: 15, hint: 'Enter 0 if none.' })}
                {select('adultMen', 'Do adult men live there?', YES_NO, 'sm:col-span-2')}
                {optional('safeguardingNote', 'Anything a caseworker should know for safety?', 'Frequent visitors, for example. No medical or other private details.')}
                {optional('experience', 'Hosting experience')}
              </Section>

              <Section step="4" title="Two references" intro="Two different people who know you and agree to be contacted. Each needs their own phone number." plain>
                {f.references.map((r, i) => (
                  <fieldset key={i} className="rounded-xl bg-sand-50 p-4">
                    <legend className="sr-only">Reference {i + 1}</legend>
                    <p aria-hidden="true" className="mb-3 text-sm font-bold">Reference {i + 1}</p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {text(`ref${i}name`, 'Name', r.name, (v) => setReference(i, 'name', v), { maxLength: 80 })}
                      {text(`ref${i}phone`, 'Phone', r.phone, (v) => setReference(i, 'phone', v), { type: 'tel', maxLength: 20, placeholder: '09…' })}
                      {text(`ref${i}relationship`, 'How they know you', r.relationship, (v) => setReference(i, 'relationship', v), { maxLength: 60, className: 'sm:col-span-2' })}
                    </div>
                  </fieldset>
                ))}
              </Section>

              <Section step="5" title="Safeguarding commitments" intro="These protect the women who may stay with you. All seven are required." plain
                aside={`${COMMITMENTS.filter(([k]) => f[k]).length} of ${COMMITMENTS.length} accepted`}>
                <ul className="space-y-2.5">
                  {COMMITMENTS.map(([k, label]) => (
                    <li key={k}>
                      <label className={`flex cursor-pointer items-start gap-3.5 rounded-xl border px-4 py-3.5 text-[15px] leading-relaxed transition-colors focus-within:ring-4 focus-within:ring-forest-200 ${f[k] ? 'border-forest-700 bg-forest-100' : 'border-sand-300 hover:bg-sand-50'}`}>
                        <input id={k} type="checkbox" required checked={f[k]} onChange={() => set(k, !f[k])} className="mt-0.5 h-5 w-5 shrink-0 accent-forest-700" />
                        <span>{label}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </Section>

              <div className="rounded-2xl border border-sand-200 bg-white p-5 sm:p-6">
                {!ready && (
                  <div className="mb-4" id="remaining">
                    <p className="text-sm font-semibold">{errors.length} {errors.length === 1 ? 'item' : 'items'} left before you can send</p>
                    <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-sm">
                      {errors.map((x) => (
                        <li key={`${x.id}-${x.message}`}>
                          <button type="button" onClick={() => goTo(x.id)} className="text-left text-forest-700 underline underline-offset-2 hover:text-forest-950">{x.label}</button>
                          {!x.id.startsWith('agree') && <span className="text-muted">: {x.message}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {ready && <p className="mb-4 flex items-center gap-2 text-sm font-semibold text-forest-700" role="status"><CheckCircle2 size={18} /> Everything is complete. You can send your application.</p>}
                {error && <p role="alert" className="mb-4 flex items-start gap-2 rounded-xl bg-danger-100 px-4 py-3 text-sm text-danger-700"><AlertCircle size={18} className="mt-0.5 shrink-0" /> {error}</p>}
                <button type="submit" disabled={!ready || busy} aria-describedby={ready ? undefined : 'remaining'}
                  className={`flex h-14 w-full items-center justify-center gap-2 rounded-xl text-base font-bold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-forest-200 ${ready ? 'bg-forest-700 text-white shadow-md hover:bg-forest-800 disabled:opacity-70' : 'cursor-not-allowed bg-sand-200 text-muted'}`}>
                  {busy ? <><Loader2 size={18} className="animate-spin" /> Sending…</> : <><Send size={18} /> Send application</>}
                </button>
              </div>
            </form>
          )}
        </main>

        <aside className="space-y-4 lg:sticky lg:top-6">
          <div className="rounded-2xl border border-sand-200 bg-white p-5">
            <p className="flex items-center gap-2 font-semibold"><ShieldCheck size={18} className="text-forest-700" /> How hosting stays safe</p>
            <ul className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
              <li>Applying does not make you a host. Every step is checked first.</li>
              <li>There is no public list of hosts, and you cannot browse cases or choose a woman.</li>
              <li>A trained caseworker arranges every stay, only with her agreement.</li>
              <li>Each stay is short, reviewed and has a plan to move to a qualified provider.</li>
              <li>Shelter, medical, legal and counselling services stay with qualified organisations.</li>
            </ul>
          </div>
          <p className="px-1 text-xs leading-relaxed text-muted">Prototype with fictional data. No real background checks are performed and no partnership is implied.</p>
        </aside>
      </div>
    </div>
  )
}

function Section({ step, title, intro, aside, plain, children }) {
  return (
    <section aria-labelledby={`section-${step}`} className="rounded-2xl border border-sand-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-forest-700 text-sm font-bold text-white">{step}</span>
        <h2 id={`section-${step}`} className="text-xl font-bold tracking-tight">{title}</h2>
        {aside && <span className="ml-auto text-sm font-semibold text-muted">{aside}</span>}
      </div>
      {intro && <p className="mt-2 text-sm leading-relaxed text-muted">{intro}</p>}
      <div className={plain ? 'mt-5 space-y-4' : 'mt-5 grid gap-5 sm:grid-cols-2'}>{children}</div>
    </section>
  )
}

const Optional = () => <span className="rounded-md bg-sand-100 px-1.5 py-0.5 text-xs font-medium text-muted">Optional</span>

function Field({ id, label, hint, error, optional, className = '', children }) {
  return (
    <div className={`flex min-w-0 flex-col ${className}`}>
      <label htmlFor={id} className="text-sm font-semibold">{label} {optional && <Optional />}</label>
      {hint && <p className="mt-0.5 text-[13px] text-muted">{hint}</p>}
      {children}
      {error && <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-[13px] text-danger-700"><AlertCircle size={15} className="mt-0.5 shrink-0" /> {error}</p>}
    </div>
  )
}
