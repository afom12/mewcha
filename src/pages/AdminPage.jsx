import { useState } from 'react'
import {
  LayoutDashboard, BadgeCheck, Users, ChartColumn, ScrollText, Settings,
  Loader2, CheckCircle2, ShieldCheck, HandHeart,
} from 'lucide-react'
import VolunteersAdmin from './VolunteersAdmin'
import ServiceDetailsForm from '../components/ServiceDetailsForm'
import { emptyDetails, detailsToBody } from '../lib/matching'
import { api, useLive } from '../lib/api'
import { etb0, clock } from '../lib/i18n'
import { Panel, StatStrip, Button, EmptyState } from '../components/ui'
import { HBarChart, DonutChart, ColumnChart, MetricTile } from '../components/charts'
import StaffShell from '../components/StaffShell'

const CHANNEL = { app: 'Mobile app', ussd: 'Basic phone (USSD)', branch: 'Partner service point', duress: 'Danger PIN', hold: 'Hold-for-help' }
const PRIORITY = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' }
const STATUS = { new: 'New', contacted: 'Contacted', supported: 'Grant sent', sheltered: 'Safe house', training: 'Training', independent: 'Independent' }
const METHOD = { wallet: 'Assistance wallet', cash: 'Voucher code', mobile: 'Mobile money' }
const TYPE = { one_stop: 'One-Stop Centre', legal: 'Legal aid', psychosocial: 'Counselling', health: 'Health care', shelter: 'Safe house', livelihood: 'Skills & work' }

export default function AdminPage({ me, logout }) {
  const [tab, setTab] = useState('overview')

  const nav = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Programme' },
    { id: 'partners', label: 'Partners', icon: BadgeCheck, group: 'Programme' },
    { id: 'caseworkers', label: 'Caseworkers', icon: Users, group: 'Programme' },
    { id: 'insights', label: 'Insights', icon: ChartColumn, group: 'Programme' },
    { id: 'volunteers', label: 'Host volunteers', icon: HandHeart, group: 'Community' },
    { id: 'audit', label: 'Audit log', icon: ScrollText, group: 'Community' },
  ]
  const bottomNav = [{ id: 'settings', label: 'Settings', icon: Settings }]

  const titles = {
    overview: 'Overview', partners: 'Partners', caseworkers: 'Caseworkers',
    insights: 'Insights', volunteers: 'Host volunteers', audit: 'Audit log', settings: 'Settings',
  }

  return (
    <StaffShell
      roleLabel="Programme admin"
      me={me}
      logout={logout}
      nav={nav}
      bottomNav={bottomNav}
      active={tab}
      onNavigate={setTab}
      title={titles[tab]}
    >
      {tab === 'overview' && <Overview />}
      {tab === 'partners' && <Directory />}
      {tab === 'caseworkers' && <CaseworkersNote />}
      {tab === 'insights' && <Insights />}
      {tab === 'volunteers' && <VolunteersAdmin />}
      {tab === 'audit' && <Audit />}
      {tab === 'settings' && (
        <Panel className="p-5">
          <p className="font-display text-lg text-ink">Settings</p>
          <p className="mt-1 text-sm text-muted">This prototype uses fictional data. Demo mode can be reset from the launcher.</p>
        </Panel>
      )}
    </StaffShell>
  )
}

function Overview() {
  const { data: d } = useLive('/admin/impact', ['cases', 'referrals', 'fund', 'alerts', 'survivor'])
  const { data: services } = useLive('/admin/services', ['services'])
  if (!d) return <Loader2 className="mx-auto animate-spin text-spruce" />

  const awaiting = (services ?? []).filter((s) => !s.verified)
  const keyNumbers = [
    { label: 'Women helped', value: d.totals.requests },
    { label: 'Average response time', value: d.medianMinutesToFirstAction == null ? '–' : `${d.medianMinutesToFirstAction} min` },
    { label: 'Open critical cases', value: d.byPriority?.critical ?? 0, tone: 'warn' },
    { label: 'Verified partners', value: (services ?? []).filter((s) => s.verified).length },
  ]

  return (
    <div className="space-y-5">
      <p className="flex items-center gap-1.5 text-sm text-muted">
        <ShieldCheck size={15} strokeWidth={1.75} className="text-spruce" />
        Anonymous totals only. No names, no answers, no locations.
      </p>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {keyNumbers.map((m) => (
          <MetricTile key={m.label} label={m.label} value={m.value} tone={m.tone} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <DonutChart
          title="Priority mix"
          subtitle="Open and closed requests"
          data={d.byPriority}
          labels={PRIORITY}
          colors={['#B3261E', '#C2701A', '#2F6690', '#5B8A6A']}
        />
        <HBarChart title="How women reached help" subtitle="By channel" data={d.byChannel} labels={CHANNEL} />
        <ColumnChart title="Where cases are now" subtitle="Pathway stage" data={d.byStatus} labels={STATUS} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <HBarChart
          title="Referral outcomes"
          subtitle={`Completion rate ${d.referrals.completionRate}%`}
          data={d.referrals.byStatus}
          labels={{ sent: 'Waiting', accepted: 'Accepted', completed: 'Completed', declined: 'Declined' }}
          accent="medium"
        />
        <Panel className="overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <p className="font-display text-base text-ink">Partners awaiting verification</p>
            <p className="mt-0.5 text-xs text-muted">Verify before they can receive referrals.</p>
          </div>
          {awaiting.length === 0 ? (
            <EmptyState>No partners waiting. New organisations appear here after registration.</EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {awaiting.map((s) => (
                <VerifyRow key={s.id} s={s} />
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}

function VerifyRow({ s }) {
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  async function verify() {
    setBusy(true)
    try {
      await api(`/admin/services/${s.id}`, { method: 'PATCH', body: { verified: true } })
      setConfirm(false)
    } finally { setBusy(false) }
  }
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
      <div className="min-w-0 flex-1">
        <p className="font-medium text-ink">{s.name}</p>
        <p className="text-xs text-muted">{TYPE[s.type]} · {s.area}</p>
      </div>
      {!confirm ? (
        <Button size="sm" onClick={() => setConfirm(true)}>Verify partner</Button>
      ) : (
        <span className="flex items-center gap-2">
          <span className="text-xs text-muted">Confirm verification?</span>
          <Button size="sm" disabled={busy} onClick={verify}>Confirm</Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button>
        </span>
      )}
    </li>
  )
}

function Insights() {
  const { data: d } = useLive('/admin/impact', ['cases', 'referrals', 'fund', 'alerts', 'survivor'])
  if (!d) return <Loader2 className="mx-auto animate-spin text-spruce" />
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        {[
          ['Requests for help', d.totals.requests],
          ['Median response', d.medianMinutesToFirstAction == null ? '–' : `${d.medianMinutesToFirstAction} min`],
          ['Referrals done', `${d.referrals.completionRate}%`],
          ['Danger alerts', d.totals.alerts],
          ['Training / independent', d.totals.training + d.totals.independent],
        ].map(([label, value]) => (
          <MetricTile key={label} label={label} value={value} />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <DonutChart title="Priority of requests" data={d.byPriority} labels={PRIORITY} colors={['#B3261E', '#C2701A', '#2F6690', '#5B8A6A']} />
        <HBarChart title="How women reached help" data={d.byChannel} labels={CHANNEL} />
        <ColumnChart title="Where each case is now" data={d.byStatus} labels={STATUS} />
        <HBarChart title="Referrals by service" data={d.referrals.byType} labels={{}} accent="marigold" />
        <DonutChart title="Emergency payout method" data={d.grants.byMethod} labels={METHOD} />
        <HBarChart title="Referral outcomes" data={d.referrals.byStatus} labels={{ sent: 'Waiting', accepted: 'Accepted', completed: 'Completed', declined: 'Declined' }} accent="medium" />
      </div>
      <Panel className="p-5">
        <p className="mb-4 font-display text-base text-ink">Support paid out <span className="font-normal text-muted">· simulated</span></p>
        <StatStrip cols={5} items={[
          ['Emergency grants', etb0(d.grants.amount)],
          ['Recovery grants approved', d.recovery.approved ? `${d.recovery.approved} · ${etb0(d.recovery.amount)}` : '0'],
          ['Recovery requests waiting', d.recovery.pending],
          ['Voucher codes redeemed', `${d.cashCodes.collected} of ${d.cashCodes.issued}`],
          ['Fund balance', etb0(d.fund.total)],
        ].map(([label, value]) => ({ label, value }))} />
      </Panel>
    </div>
  )
}

function CaseworkersNote() {
  return (
    <Panel className="p-5">
      <p className="font-display text-lg text-ink">Caseworkers</p>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        This prototype seeds one caseworker account (<span className="font-mono text-ink">hana</span>).
        A full programme would list active caseworkers, coverage areas and caseload here.
      </p>
      <div className="mt-4 flex items-center gap-3 rounded-[10px] border border-line bg-canvas px-4 py-3">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-spruce-soft text-xs font-semibold text-spruce">H</span>
        <div>
          <p className="text-sm font-medium text-ink">Hana Tadesse</p>
          <p className="text-xs text-muted">Caseworker · Addis Ababa</p>
        </div>
      </div>
    </Panel>
  )
}

function Directory() {
  const { data } = useLive('/admin/services', ['services'])
  if (!data) return <Loader2 className="mx-auto animate-spin text-spruce" />
  const update = (id, body) => api(`/admin/services/${id}`, { method: 'PATCH', body })
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Only verified services can receive referrals or appear in the help guide.</p>
      <RegisterOrganisation />
      <Panel className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="px-4 py-3 font-medium">Service</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Area</th>
              <th className="px-4 py-3 font-medium">Capacity</th>
              <th className="px-4 py-3 font-medium">Referrals</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {data.map((s) => (
              <tr key={s.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-medium">{s.name}</td>
                <td className="px-4 py-3 text-muted">{TYPE[s.type]}</td>
                <td className="px-4 py-3 text-muted">{s.area}</td>
                <td className="px-4 py-3">
                  {s.capacity == null ? <span className="text-muted">–</span> : (
                    <span className="flex items-center gap-2">
                      <button type="button" onClick={() => update(s.id, { capacity: Math.max(0, s.capacity - 1) })} className="h-6 w-6 rounded-[6px] border border-line">−</button>
                      <b className="font-tabular w-6 text-center">{s.capacity}</b>
                      <button type="button" onClick={() => update(s.id, { capacity: s.capacity + 1 })} className="h-6 w-6 rounded-[6px] border border-line">+</button>
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs">
                  {s.type === 'shelter'
                    ? <span className="text-muted">by capacity</span>
                    : s.accepting === 1 ? <span className="font-medium text-spruce">Accepting</span>
                      : s.accepting === 0 ? <span className="font-medium text-risk-critical">Paused</span>
                        : <span className="text-muted">Not stated</span>}
                </td>
                <td className="px-4 py-3">
                  <VerifyPartnerButton s={s} update={update} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  )
}

function VerifyPartnerButton({ s, update }) {
  const [confirm, setConfirm] = useState(false)
  if (s.verified) {
    return (
      <button
        type="button"
        onClick={() => update(s.id, { verified: false })}
        className="inline-flex items-center gap-1 rounded-full bg-spruce-soft px-2.5 py-1 text-xs font-medium text-spruce"
      >
        <CheckCircle2 size={12} strokeWidth={1.75} /> Verified
      </button>
    )
  }
  if (!confirm) {
    return <Button size="sm" onClick={() => setConfirm(true)}>Verify partner</Button>
  }
  return (
    <span className="flex items-center gap-1">
      <Button size="sm" onClick={() => { update(s.id, { verified: true }); setConfirm(false) }}>Confirm</Button>
      <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button>
    </span>
  )
}

function Audit() {
  const { data } = useLive('/admin/audit', ['cases', 'referrals', 'alerts', 'fund', 'services'])
  if (!data) return <Loader2 className="mx-auto animate-spin text-spruce" />
  return (
    <Panel className="divide-y divide-line">
      <div className="px-4 py-3 sm:px-5">
        <p className="text-sm text-muted">Who did what, and when. Case content is never written here.</p>
      </div>
      {data.map((e) => (
        <div key={e.id} className="flex flex-wrap gap-x-4 gap-y-0.5 px-4 py-2.5 text-sm sm:flex-nowrap sm:px-5">
          <span className="font-tabular w-14 shrink-0 text-xs text-muted">{clock(e.ts)}</span>
          <span className="w-auto shrink-0 truncate text-xs font-medium text-spruce sm:w-48">{e.actor} <span className="font-normal text-muted">· {e.role}</span></span>
          <span className="w-full sm:w-auto">{e.action}</span>
        </div>
      ))}
    </Panel>
  )
}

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
  const input = 'mt-1 h-10 w-full rounded-[6px] border border-line bg-surface px-3 outline-none focus:border-spruce'
  return (
    <Panel className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">Register an organisation <span className="font-normal text-muted">· starts unverified</span></p>
        <Button size="sm" variant="secondary" onClick={() => setOpen((x) => !x)}>{open ? 'Close' : 'Add organisation'}</Button>
      </div>
      {open && (
        <div className="mt-4 space-y-4 border-t border-line pt-4 text-sm">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="lg:col-span-2">Name<input value={base.name} onChange={(e) => setBase({ ...base, name: e.target.value })} className={input} /></label>
            <label>Type<select value={base.type} onChange={(e) => setBase({ ...base, type: e.target.value })} className={input}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <label>Area<input value={base.area} onChange={(e) => setBase({ ...base, area: e.target.value })} className={input} /></label>
            <label>Phone<input value={base.phone} onChange={(e) => setBase({ ...base, phone: e.target.value })} className={input} /></label>
          </div>
          <ServiceDetailsForm value={details} onChange={setDetails} onSubmit={() => (base.name.trim().length >= 3 && base.area.trim().length >= 2 ? submit() : setMsg('Name and area are required.'))} busy={busy} submitLabel="Register organisation" />
        </div>
      )}
      {msg && <p role="status" className="mt-2 text-sm text-spruce">{msg}</p>}
    </Panel>
  )
}
