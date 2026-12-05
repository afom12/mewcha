import { useState } from 'react'
import { LogOut, BarChart3, BookUser, ScrollText, CheckCircle2, ShieldCheck, HandHeart } from 'lucide-react'
import VolunteersAdmin from './VolunteersAdmin'
import ServiceDetailsForm from '../components/ServiceDetailsForm'
import { emptyDetails, detailsToBody } from '../lib/matching'
import { api, useLive } from '../lib/api'
import { etb0, clock } from '../lib/i18n'
import { Card, StatStrip, LoadState, StaleNotice } from '../components/ui'

const CHANNEL = { app: 'Mobile app', ussd: 'Basic phone (USSD)', branch: 'Partner service point', duress: 'Danger PIN', hold: 'Hold-for-help' }
const PRIORITY = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' }
const STATUS = { new: 'New', contacted: 'Contacted', supported: 'Grant sent', sheltered: 'Safe house', training: 'Training', independent: 'Independent' }
const METHOD = { wallet: 'Assistance wallet', cash: 'Voucher code', mobile: 'Mobile money' }
const TYPE = { one_stop: 'One-Stop Centre', legal: 'Legal aid', psychosocial: 'Counselling', health: 'Health care', shelter: 'Safe house', livelihood: 'Skills & work' }

export default function AdminPage({ me, logout }) {
  const [tab, setTab] = useState('impact')
  return (
    <div className="paper min-h-full">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3 bg-forest-900 px-4 py-4 text-sand-50 sm:px-8">
        <p className="font-display text-xl">Mewcha <span className="font-sans text-sm text-forest-200">· Programme admin</span></p>
        <div className="order-last flex w-full gap-1 overflow-x-auto rounded-lg bg-white/8 p-1 text-sm lg:order-none lg:ml-6 lg:w-auto">
          {[['impact', 'Impact', BarChart3], ['volunteers', 'Host volunteers', HandHeart], ['directory', 'Service directory', BookUser], ['audit', 'Audit log', ScrollText]].map(([id, label, Icon]) => (
            <button key={id} onClick={() => setTab(id)} className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 font-semibold ${tab === id ? 'bg-sand-50 text-forest-950' : 'text-sand-100 hover:bg-white/10'}`}><Icon size={14} /> {label}</button>
          ))}
        </div>
        <span className="ml-auto text-sm">{me.name}</span>
        <button onClick={logout} title="Sign out" className="rounded-md p-1.5 hover:bg-white/10"><LogOut size={16} /></button>
      </header>
      <div className="mx-auto max-w-6xl p-4 sm:p-8">
        {tab === 'impact' && <Impact />}
        {tab === 'volunteers' && <VolunteersAdmin />}
        {tab === 'directory' && <Directory />}
        {tab === 'audit' && <Audit />}
      </div>
    </div>
  )
}

function Impact() {
  const live = useLive('/admin/impact', ['cases', 'referrals', 'fund', 'alerts', 'survivor'])
  const d = live.data
  if (!d) return <LoadState live={live} />
  const reach = [
    ['Requests for help', d.totals.requests],
    ['Median time to first action', d.medianMinutesToFirstAction == null ? '–' : `${d.medianMinutesToFirstAction} min`],
    ['Referrals completed', `${d.referrals.completionRate}%`],
    ['Danger alerts handled', d.totals.alerts],
    ['Reached training or independence', d.totals.training + d.totals.independent],
  ]
  const money = [
    ['Emergency grants', etb0(d.grants.amount)],
    ['Recovery grants approved', d.recovery.approved ? `${d.recovery.approved} · ${etb0(d.recovery.amount)}` : '0'],
    ['Recovery requests waiting', d.recovery.pending],
    ['Voucher codes redeemed', `${d.cashCodes.collected} of ${d.cashCodes.issued}`],
    ['Fund balance', etb0(d.fund.total)],
  ]
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-forest-950 sm:text-4xl">Impact</h1>
        <StaleNotice live={live} />
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><ShieldCheck size={15} className="text-forest-700" /> Anonymous totals only. No names, no answers, no locations. Updates live.</p>
      </div>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-ink">Reach and response</h2>
        <StatStrip cols={5} items={reach.map(([label, value]) => ({ label, value }))} />
      </section>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-ink">Support paid out <span className="font-normal text-muted">· simulated in this prototype</span></h2>
        <StatStrip cols={5} items={money.map(([label, value]) => ({ label, value }))} />
      </section>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Bars title="How women reached help" data={d.byChannel} labels={CHANNEL} />
        <Bars title="Priority of requests" data={d.byPriority} labels={PRIORITY} tone="clay" />
        <Bars title="Where each case is now" data={d.byStatus} labels={STATUS} />
        <Bars title="Referrals by service" data={d.referrals.byType} labels={{}} tone="gold" />
        <Bars title="How emergency money was paid" data={d.grants.byMethod} labels={METHOD} tone="gold" />
        <Bars title="Referral outcomes" data={d.referrals.byStatus} labels={{ sent: 'Waiting', accepted: 'Accepted', completed: 'Completed', declined: 'Declined' }} />
      </div>
    </div>
  )
}

function Bars({ title, data, labels, tone = 'forest' }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1])
  const max = Math.max(1, ...entries.map(([, v]) => v))
  const color = { forest: 'bg-forest-600', clay: 'bg-clay-500', gold: 'bg-gold-500' }[tone]
  return (
    <Card className="p-5">
      <p className="mb-3 font-semibold">{title}</p>
      {entries.length === 0 && <p className="text-sm text-muted">No data yet.</p>}
      <ul className="space-y-2">
        {entries.map(([k, v]) => (
          <li key={k} className="grid grid-cols-[minmax(0,120px)_1fr_32px] items-center gap-3 text-sm">
            <span className="truncate text-muted">{labels[k] ?? k}</span>
            <span className="h-3 rounded-full bg-sand-100"><span className={`block h-3 rounded-full ${color}`} style={{ width: `${(v / max) * 100}%` }} /></span>
            <span className="text-right font-semibold">{v}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function Directory() {
  const live = useLive('/admin/services', ['services'])
  const data = live.data
  if (!data) return <LoadState live={live} />
  const update = (id, body) => api(`/admin/services/${id}`, { method: 'PATCH', body })
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-3xl text-forest-950 sm:text-4xl">Verified service directory</h1>
        <p className="mt-1 text-sm text-muted">Only verified services can receive referrals or appear in the help guide. Keep capacity up to date so caseworkers never send a woman to a full safe house.</p>
      </div>
      <StaleNotice live={live} />
      <RegisterOrganisation />
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-sm">
          <thead className="bg-sand-50 text-left text-xs uppercase tracking-wider text-muted">
            <tr><th className="px-4 py-3">Service</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Area</th><th className="px-4 py-3">Capacity</th><th className="px-4 py-3">Referrals</th><th className="px-4 py-3">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-sand-200">
            {data.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-semibold">{s.name}</td>
                <td className="px-4 py-3 text-muted">{TYPE[s.type]}</td>
                <td className="px-4 py-3 text-muted">{s.area}</td>
                <td className="px-4 py-3">
                  {s.capacity == null ? <span className="text-muted">–</span> : (
                    <span className="flex items-center gap-2">
                      <button onClick={() => update(s.id, { capacity: Math.max(0, s.capacity - 1) })} className="h-6 w-6 rounded border border-sand-300">−</button>
                      <b className="w-6 text-center">{s.capacity}</b>
                      <button onClick={() => update(s.id, { capacity: s.capacity + 1 })} className="h-6 w-6 rounded border border-sand-300">+</button>
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs">{s.type === 'shelter' ? <span className="text-muted">by capacity</span> : s.accepting === 1 ? <span className="font-semibold text-forest-700">Accepting</span> : s.accepting === 0 ? <span className="font-semibold text-danger-700">Paused</span> : <span className="text-gold-600">Not stated</span>}</td>
                <td className="px-4 py-3">
                  <button onClick={() => update(s.id, { verified: !s.verified })}
                    className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${s.verified ? 'bg-forest-100 text-forest-700' : 'bg-sand-200 text-muted'}`}>
                    {s.verified ? <><CheckCircle2 size={12} /> Verified</> : 'Verify'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <p className="px-4 py-8 text-center text-sm text-muted">No services are registered yet. Use “Add organisation” above.</p>}
      </Card>
    </div>
  )
}

function Audit() {
  const live = useLive('/admin/audit', ['cases', 'referrals', 'alerts', 'fund', 'services'])
  const data = live.data
  if (!data) return <LoadState live={live} />
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-3xl text-forest-950 sm:text-4xl">Audit log</h1>
        <p className="mt-1 text-sm text-muted">Who did what, and when. Case content is never written here.</p>
      </div>
      <StaleNotice live={live} />
      <Card className="divide-y divide-sand-200">
        {data.length === 0 && <p className="px-5 py-8 text-center text-sm text-muted">No activity recorded yet.</p>}
        {data.map((e) => (
          <div key={e.id} className="flex flex-wrap gap-x-4 gap-y-0.5 px-4 py-2.5 text-sm sm:flex-nowrap sm:px-5">
            <span className="w-14 shrink-0 text-xs text-muted">{clock(e.ts)}</span>
            <span className="w-auto shrink-0 truncate text-xs font-semibold text-forest-800 sm:w-48">{e.actor} <span className="font-normal text-muted">· {e.role}</span></span>
            <span className="w-full sm:w-auto">{e.action}</span>
          </div>
        ))}
      </Card>
    </div>
  )
}

// Simple registration into the existing directory. New organisations start unverified.
const TYPES = [['one_stop', 'One-Stop Centre'], ['legal', 'Legal aid'], ['psychosocial', 'Counselling'], ['health', 'Health care'], ['shelter', 'Safe house'], ['livelihood', 'Skills & work']]
function RegisterOrganisation() {
  const [open, setOpen] = useState(false)
  const [base, setBase] = useState({ name: '', type: 'psychosocial', area: '', phone: '', hours: '' })
  const [details, setDetails] = useState(emptyDetails)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  async function submit() {
    setBusy(true); setMsg('')
    try {
      await api('/admin/services', { method: 'POST', body: { ...base, phone: base.phone || undefined, hours: base.hours || undefined, details: detailsToBody(details) } })
      setMsg(`${base.name} registered. Verify it before it can receive referrals.`)
      setBase({ name: '', type: 'psychosocial', area: '', phone: '', hours: '' }); setDetails(emptyDetails()); setOpen(false)
    } catch (e) { setMsg(e.message) } finally { setBusy(false) }
  }
  const input = 'mt-1 h-10 w-full rounded-lg border border-sand-300 bg-white px-3 outline-none focus:border-forest-700'
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">Register an organisation <span className="font-normal text-muted">· starts unverified</span></p>
        <button onClick={() => setOpen((x) => !x)} className="h-9 rounded-lg border border-sand-300 px-3 text-sm font-semibold hover:bg-sand-100">{open ? 'Close' : 'Add organisation'}</button>
      </div>
      {open && (
        <div className="mt-4 space-y-4 border-t border-sand-200 pt-4 text-sm">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="lg:col-span-2">Name<input value={base.name} onChange={(e) => setBase({ ...base, name: e.target.value })} className={input} /></label>
            <label>Type<select value={base.type} onChange={(e) => setBase({ ...base, type: e.target.value })} className={input}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <label>Area<input value={base.area} onChange={(e) => setBase({ ...base, area: e.target.value })} className={input} /></label>
            <label>Phone<input value={base.phone} onChange={(e) => setBase({ ...base, phone: e.target.value })} className={input} /></label>
          </div>
          <ServiceDetailsForm value={details} onChange={setDetails} onSubmit={() => (base.name.trim().length >= 3 && base.area.trim().length >= 2 ? submit() : setMsg('Name and area are required.'))} busy={busy} submitLabel="Register organisation" />
        </div>
      )}
      {msg && <p role="status" className="mt-2 text-sm text-forest-700">{msg}</p>}
    </Card>
  )
}
