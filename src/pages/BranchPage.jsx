import { useEffect, useState } from 'react'
import { DoorClosed, Coffee, PhoneCall, MessageSquareOff, CheckCircle2, ShieldCheck, Banknote, AlertCircle, LogOut, Loader2 } from 'lucide-react'
import { api } from '../lib/api'
import { encryptForOrg, orgPublicKey } from '../lib/crypto'
import { etb0, clock } from '../lib/i18n'
import BankMark from '../phone/BankMark'
import { Card } from '../components/ui'

const PHRASE = '“I have an appointment with Biruh.”'
const EMPTY = { alias: '', danger: null, children: null, safePhone: null, safeTime: 'afternoon', note: '' }

export default function BranchPage({ me, logout }) {
  const [tab, setTab] = useState('referral')
  return (
    <div className="paper min-h-full">
      <header className="flex flex-wrap items-center gap-3 bg-forest-900 px-4 py-4 text-sand-50 sm:px-8">
        <BankMark size={30} />
        <div><p className="font-semibold">Partner service point</p><p className="text-xs text-forest-200">{me.branch} · Front desk</p></div>
        <div className="order-last flex w-full gap-1 rounded-lg bg-white/8 p-1 text-sm lg:order-none lg:ml-8 lg:w-auto">
          {[['referral', 'Discreet referral'], ['redeem', 'Voucher code']].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} className={`flex-1 rounded-md px-3 py-1.5 font-semibold lg:flex-none ${tab === id ? 'bg-sand-50 text-forest-950' : 'text-sand-100 hover:bg-white/10'}`}>{label}</button>
          ))}
        </div>
        <span className="ml-auto rounded-full bg-white/10 px-3 py-1 text-xs">{me.name}</span>
        <button onClick={logout} title="Sign out" className="rounded-md p-1.5 hover:bg-white/10"><LogOut size={16} /></button>
      </header>
      {tab === 'redeem' ? <RedeemCash /> : <Referral />}
    </div>
  )
}

function Referral() {
  const [form, setForm] = useState(EMPTY)
  const [done, setDone] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const nameOk = form.alias.trim().length >= 2
  const ready = nameOk && form.danger !== null && form.children !== null && form.safePhone !== null

  async function submit() {
    if (!nameOk) { setError('Enter her full name (demo example: Fiyda).'); return }
    setBusy(true); setError('')
    try {
      // Encrypted on this computer before it is sent.
      const encrypted = await encryptForOrg({
        answers: { leaveToday: form.danger, children: form.children },
        note: `Service point referral. Safe phone: ${form.safePhone ? 'yes' : 'no, will return to the service point'}. ${form.note}`.trim(),
      }, await orgPublicKey('/api/branch/org-key'))
      const { caseId } = await api('/branch/referral', { method: 'POST', body: {
        alias: form.alias.trim(), danger: form.danger, safeTime: form.safePhone ? form.safeTime : null, encrypted,
      } })
      setDone(caseId)
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 p-4 sm:p-8 lg:grid-cols-[1fr_1.2fr]">
      <div className="space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">When a customer says</p>
          <p className="mt-2 font-display text-2xl leading-tight text-forest-950 sm:text-3xl">{PHRASE}</p>
          <p className="mt-2 text-sm text-muted">It means she needs help with violence at home. Stay calm and act normally.</p>
        </div>
        {[
          { icon: DoorClosed, t: 'Invite her to a private room', d: 'Say: “Let me check the appointment list. Please come this way.”' },
          { icon: MessageSquareOff, t: 'Do not ask for details in public', d: 'Never repeat what she says at the counter.' },
          { icon: Coffee, t: 'Offer water and a seat', d: 'Let her know she is safe here.' },
          { icon: PhoneCall, t: 'Open a discreet case', d: 'Fill in the short form. A caseworker is alerted at once.' },
        ].map((s, i) => (
          <Card key={i} className="flex gap-3 p-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-forest-100 text-forest-700"><s.icon size={18} /></span>
            <div><p className="text-sm font-semibold">{i + 1}. {s.t}</p><p className="text-xs text-muted">{s.d}</p></div>
          </Card>
        ))}
      </div>
      <Card className="p-5 sm:p-6">
        {done ? (
          <div className="slide-in py-10 text-center">
            <CheckCircle2 size={52} className="mx-auto text-forest-700" />
            <p className="mt-4 font-display text-2xl text-forest-950">Case {done} opened</p>
            <p className="mt-2 text-sm text-muted">The caseworker has been alerted. Stay with her in the private room until they call.</p>
            <button onClick={() => { setDone(null); setForm(EMPTY) }} className="mt-6 rounded-lg border border-forest-700 px-4 py-2 text-sm font-semibold text-forest-800">New referral</button>
          </div>
        ) : (
          <div className="space-y-4">
            <div><p className="font-display text-2xl text-forest-950">Discreet referral</p><p className="text-xs text-muted">Only what is needed. Encrypted before it leaves this computer.</p></div>
            <label className="block text-sm font-medium">Full name
              <input
                value={form.alias}
                maxLength={80}
                onChange={(e) => set('alias', e.target.value)}
                placeholder="e.g. Fiyda"
                autoComplete="name"
                className="mt-1 w-full rounded-lg border border-sand-300 px-3 py-2 text-sm outline-none focus:border-forest-600"
              />
              <span className="mt-1 block text-xs text-muted">Required. Demo example: Fiyda (not a real person).</span>
            </label>
            <YesNo label="Is she in immediate danger?" value={form.danger} onChange={(v) => set('danger', v)} />
            <YesNo label="Are children with her or at risk?" value={form.children} onChange={(v) => set('children', v)} />
            <YesNo label="Does she have a phone that is safe to call?" value={form.safePhone} onChange={(v) => set('safePhone', v)} />
            {form.safePhone && (
              <div className="flex gap-2">
                {['morning', 'afternoon', 'evening'].map((k) => (
                  <button key={k} onClick={() => set('safeTime', k)} className={`flex-1 rounded-lg border py-2 text-sm capitalize ${form.safeTime === k ? 'border-forest-800 bg-forest-800 text-white' : 'border-sand-300'}`}>{k}</button>
                ))}
              </div>
            )}
            <label className="block text-sm font-medium">Note for caseworker (optional)
              <textarea rows={2} maxLength={500} value={form.note} onChange={(e) => set('note', e.target.value)} className="mt-1 w-full resize-none rounded-lg border border-sand-300 px-3 py-2 text-sm outline-none focus:border-forest-600" />
            </label>
            {error && <p className="text-sm text-danger-700">{error}</p>}
            <button disabled={!ready || busy} onClick={submit} className="flex w-full items-center justify-center gap-2 rounded-xl bg-clay-600 py-3 font-semibold text-white hover:bg-clay-700 disabled:bg-sand-300">
              {busy && <Loader2 size={16} className="animate-spin" />} Open case & alert caseworker
            </button>
            <p className="flex items-center gap-1.5 text-xs text-forest-700"><ShieldCheck size={14} /> End-to-end encrypted for the caseworker.</p>
          </div>
        )}
      </Card>
    </div>
  )
}

function RedeemCash() {
  const [code, setCode] = useState('')
  const [lookup, setLookup] = useState(null)
  const [paid, setPaid] = useState(null)
  const [busy, setBusy] = useState(false)
  // Only show the lookup that belongs to the digits currently typed.
  const check = code.length === 6 && lookup?.code === code ? lookup : null

  useEffect(() => {
    if (code.length !== 6) return
    let alive = true
    api('/branch/cash/check', { method: 'POST', body: { code } })
      .then((d) => alive && setLookup({ code, ok: true, ...d }))
      .catch((e) => alive && setLookup({ code, ok: false, error: e.message }))
    return () => { alive = false }
  }, [code])

  async function payOut() {
    setBusy(true)
    try {
      const r = await api('/branch/cash/redeem', { method: 'POST', body: { code } })
      setPaid({ amount: r.amount, at: Date.now() }); setCode('')
    } catch (e) { setLookup({ code, ok: false, error: e.message }) } finally { setBusy(false) }
  }

  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 p-4 sm:p-8 lg:grid-cols-[1fr_1.1fr] lg:gap-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">No account needed</p>
        <p className="mt-2 font-display text-2xl leading-tight text-forest-950 sm:text-3xl">Emergency support, redeemed with a 6-digit voucher code.</p>
        <p className="mt-3 text-sm text-muted">The caseworker gives her the code during a safe call or in person. She redeems it at any partner service point within 72 hours, with no account and no ID card. In this prototype the payout is simulated.</p>
        <ul className="mt-5 space-y-2 text-sm">
          <li className="flex gap-2"><ShieldCheck size={16} className="mt-0.5 text-forest-700" /> One-time code, stored only as a hash: it can't be used twice.</li>
          <li className="flex gap-2"><ShieldCheck size={16} className="mt-0.5 text-forest-700" /> Front-desk staff see only the amount, never her story.</li>
          <li className="flex gap-2"><ShieldCheck size={16} className="mt-0.5 text-forest-700" /> Every payout is logged for the fund's audit.</li>
        </ul>
      </div>
      <Card className="p-6">
        {paid ? (
          <div className="slide-in py-8 text-center">
            <CheckCircle2 size={52} className="mx-auto text-forest-700" />
            <p className="mt-4 font-display text-2xl text-forest-950">Redeemed {etb0(paid.amount)} (simulated)</p>
            <p className="mt-1 text-sm text-muted">Recorded at {clock(paid.at)}. The caseworker can see it was collected.</p>
            <button onClick={() => setPaid(null)} className="mt-6 rounded-lg border border-forest-700 px-4 py-2 text-sm font-semibold text-forest-800">Next code</button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="flex items-center gap-2 font-display text-2xl text-forest-950"><Banknote size={22} /> Redeem voucher code</p>
            <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="••••••" aria-label="Voucher code"
              className="w-full rounded-xl border-2 border-sand-300 px-4 py-3 text-center font-mono text-2xl tracking-[0.4em] sm:text-3xl sm:tracking-[0.5em] outline-none focus:border-forest-700" />
            {check && !check.ok && <p className="flex items-center gap-1.5 text-sm text-danger-700"><AlertCircle size={15} /> {check.error}</p>}
            {check?.ok && (
              <div className="slide-in rounded-xl bg-forest-100/60 p-4">
                <p className="text-xs text-muted">Emergency support payout</p>
                <p className="font-display text-3xl text-forest-950">{etb0(check.amount)}</p>
                <p className="mt-1 text-xs text-muted">Valid until {new Date(check.expiresAt).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</p>
              </div>
            )}
            <button disabled={!check?.ok || busy} onClick={payOut} className="w-full rounded-xl bg-forest-800 py-3 font-semibold text-white hover:bg-forest-900 disabled:bg-sand-300">Redeem voucher (simulated)</button>
          </div>
        )}
      </Card>
    </div>
  )
}

function YesNo({ label, value, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex shrink-0 overflow-hidden rounded-lg border border-sand-300 text-sm font-semibold">
        {[true, false].map((v) => (
          <button key={String(v)} onClick={() => onChange(v)} className={`px-4 py-1.5 ${value === v ? 'bg-forest-800 text-white' : 'bg-white text-muted'}`}>{v ? 'Yes' : 'No'}</button>
        ))}
      </div>
    </div>
  )
}
