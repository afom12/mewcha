import { useState } from 'react'
import { Inbox, BedDouble, History, UserRound, Loader2, EyeOff, ShieldCheck, Clock } from 'lucide-react'
import { api, useLive } from '../lib/api'
import { timeAgo } from '../lib/i18n'
import { Panel, Button, EmptyState } from '../components/ui'
import { DonutChart, MetricTile } from '../components/charts'
import StaffShell from '../components/StaffShell'
import ServiceDetailsForm from '../components/ServiceDetailsForm'
import { detailsFromFacts, detailsToBody } from '../lib/matching'

const NEED = { health: 'Health', psychosocial: 'Counselling', legal: 'Legal', safety: 'Safety', livelihood: 'Livelihood', children: 'Children' }
const URGENCY = {
  high: ['Urgent', 'bg-risk-critical-soft text-risk-critical'],
  medium: ['This week', 'bg-marigold-soft text-ink'],
  low: ['When possible', 'bg-risk-low-soft text-risk-low'],
}
const TIMELINE = [
  { id: 'sent', label: 'Received' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'started', label: 'Care started' },
  { id: 'completed', label: 'Done' },
]

export default function ProviderPage({ me, logout }) {
  const [tab, setTab] = useState('referrals')
  const { data } = useLive('/provider/referrals', ['referrals', 'services'])

  const nav = [
    { id: 'referrals', label: 'Referrals', icon: Inbox, group: 'Work' },
    { id: 'availability', label: 'Availability', icon: BedDouble, group: 'Work' },
    { id: 'activity', label: 'Activity', icon: History, group: 'Work' },
    { id: 'profile', label: 'Profile', icon: UserRound, group: 'Account' },
  ]

  if (!data) {
    return (
      <div className="grid h-full place-items-center bg-canvas">
        <Loader2 className="animate-spin text-spruce" size={24} />
      </div>
    )
  }

  const { service, referrals } = data
  const counts = referrals.reduce((m, r) => ({ ...m, [r.status]: (m[r.status] ?? 0) + 1 }), {})
  const titles = { referrals: 'Referrals', availability: 'Availability', activity: 'Activity', profile: 'Profile' }

  return (
    <StaffShell
      roleLabel="Partner"
      me={me}
      logout={logout}
      nav={nav}
      active={tab}
      onNavigate={setTab}
      title={titles[tab]}
    >
      {tab === 'referrals' && (
        <div className="space-y-4">
          <p className="flex items-start gap-2 rounded-[10px] border border-line bg-spruce-soft px-4 py-3 text-sm text-spruce">
            <EyeOff size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
            You only see what she agreed to share with your service. Her answers, the abuser&apos;s details and her location stay with her caseworker.
          </p>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_260px]">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MetricTile label="New" value={counts.sent ?? 0} />
              <MetricTile label="Accepted" value={counts.accepted ?? 0} />
              <MetricTile label="Completed" value={counts.completed ?? 0} />
              <MetricTile label="Declined" value={counts.declined ?? 0} />
            </div>
            <DonutChart
              title="Workload"
              data={{
                sent: counts.sent ?? 0,
                accepted: counts.accepted ?? 0,
                completed: counts.completed ?? 0,
                declined: counts.declined ?? 0,
              }}
              labels={{ sent: 'New', accepted: 'Accepted', completed: 'Done', declined: 'Declined' }}
              colors={['#E0A526', '#2F6690', '#1F5C4D', '#5E6E73']}
            />
          </div>
          {referrals.length === 0 && (
            <Panel><EmptyState>No referrals yet. New cases appear here when a caseworker sends one.</EmptyState></Panel>
          )}
          <div className="space-y-3">
            {referrals.map((r) => <ReferralRow key={r.id} r={r} />)}
          </div>
        </div>
      )}
      {tab === 'availability' && <AvailabilityTab service={service} />}
      {tab === 'activity' && <ActivityTab referrals={referrals} />}
      {tab === 'profile' && (
        <Panel className="p-5">
          <p className="font-display text-lg text-ink">{service.name}</p>
          <p className="mt-1 text-sm text-muted">{service.typeLabel} · {service.area}</p>
          <p className="mt-4 text-sm text-muted">Signed in as {me.name}. Contact the programme admin to update organisation details beyond availability.</p>
        </Panel>
      )}
    </StaffShell>
  )
}

function timelineStage(status) {
  if (status === 'declined') return -1
  if (status === 'sent') return 0
  if (status === 'accepted') return 1
  if (status === 'completed') return 3
  return 0
}

function ReferralRow({ r }) {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const update = async (status) => {
    setBusy(true)
    try {
      await api(`/provider/referrals/${r.id}`, { method: 'POST', body: { status, ...(note ? { note } : {}) } })
      setNote('')
    } finally { setBusy(false) }
  }
  const [uLabel, uTone] = URGENCY[r.urgency]
  const stage = timelineStage(r.status)
  const open = r.status === 'sent' || r.status === 'accepted'

  return (
    <Panel className={`p-4 sm:p-5 ${r.status === 'sent' ? 'ring-1 ring-marigold' : ''}`}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex-1">
          <p className="font-tabular text-xs text-muted">{r.id} · {timeAgo(r.createdAt)}</p>
          <p className="mt-0.5 font-display text-xl text-ink">{r.alias}</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${uTone}`}>{uLabel}</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {r.needs.map((n) => (
          <span key={n} className="rounded-full bg-canvas px-2.5 py-0.5 text-xs font-medium text-ink">{NEED[n]}</span>
        ))}
        <span className="inline-flex items-center gap-1 rounded-full bg-canvas px-2.5 py-0.5 text-xs text-muted">
          <Clock size={12} strokeWidth={1.75} />
          {r.safeTime ? `Contact: ${r.safeTime}` : 'Contact via caseworker only'}
        </span>
      </div>

      <p className="mt-3 rounded-[6px] bg-canvas p-3 text-sm leading-relaxed text-ink">{r.summary}</p>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-spruce"><ShieldCheck size={13} strokeWidth={1.75} /> Shared with her consent</p>

      {r.status !== 'declined' && (
        <ol className="mt-4 flex items-center gap-1">
          {TIMELINE.map((step, i) => {
            const done = stage >= i || (step.id === 'started' && stage >= 2)
            const active = (step.id === 'sent' && stage === 0) || (step.id === 'accepted' && stage === 1) || (step.id === 'started' && stage === 2) || (step.id === 'completed' && stage === 3)
            return (
              <li key={step.id} className="flex flex-1 items-center gap-1 last:flex-none">
                <div className="flex flex-col items-center gap-1">
                  <span className={`h-2 w-2 rounded-full ${done || active ? 'bg-spruce' : 'bg-line'}`} />
                  <span className={`text-[10px] ${active ? 'font-medium text-spruce' : 'text-muted'}`}>{step.label}</span>
                </div>
                {i < TIMELINE.length - 1 && <span className={`mb-4 h-px flex-1 ${stage > i ? 'bg-spruce' : 'bg-line'}`} />}
              </li>
            )
          })}
        </ol>
      )}

      {r.outcomeNote && <p className="mt-2 text-sm text-muted">Outcome: “{r.outcomeNote}”</p>}

      {open && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
            placeholder="Short outcome note for the caseworker (optional)"
            className="h-10 w-full rounded-[6px] border border-line px-3 text-sm outline-none focus:border-spruce sm:w-auto sm:min-w-[240px] sm:flex-1"
          />
          {r.status === 'sent' && (
            <Button disabled={busy} onClick={() => update('accepted')}>Accept case</Button>
          )}
          <Button disabled={busy} onClick={() => update('completed')}>Mark completed</Button>
          <Button variant="ghost" disabled={busy} onClick={() => update('declined')}>Decline</Button>
        </div>
      )}
    </Panel>
  )
}

function AvailabilityTab({ service }) {
  const isShelter = service.type === 'shelter'
  const [accepting, setAccepting] = useState(service.facts?.accepting !== false)
  const [beds, setBeds] = useState(service.capacity ?? 0)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  async function save() {
    setBusy(true); setMsg('')
    try {
      await api('/provider/service', {
        method: 'PATCH',
        body: detailsToBody({
          ...detailsFromFacts(service.facts),
          accepting: isShelter ? true : accepting,
        }),
      })
      setMsg(isShelter ? `${beds} beds free shown locally. Update capacity with the programme admin if needed.` : accepting ? 'Accepting referrals.' : 'Not accepting referrals.')
    } catch (e) {
      setMsg(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel className="p-5">
      <p className="font-display text-lg text-ink">Availability</p>
      <p className="mt-1 text-sm text-muted">{service.name} · {service.area}</p>

      {!isShelter && (
        <label className="mt-5 flex items-center justify-between gap-4 rounded-[10px] border border-line bg-canvas px-4 py-3">
          <span>
            <span className="block text-sm font-medium text-ink">Accepting referrals</span>
            <span className="text-xs text-muted">Turn off when your team cannot take new cases.</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={accepting}
            onClick={() => setAccepting((v) => !v)}
            className={`relative h-7 w-12 rounded-full transition ${accepting ? 'bg-spruce' : 'bg-line'}`}
          >
            <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-surface shadow transition ${accepting ? 'left-5' : 'left-0.5'}`} />
          </button>
        </label>
      )}

      {(isShelter || service.capacity != null) && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[10px] border border-line bg-canvas px-4 py-3">
          <span className="text-sm font-medium text-ink">Beds free</span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setBeds((n) => Math.max(0, n - 1))} className="grid h-9 w-9 place-items-center rounded-[6px] border border-line bg-surface text-lg font-medium">−</button>
            <span className="font-tabular w-8 text-center text-xl font-semibold">{beds}</span>
            <button type="button" onClick={() => setBeds((n) => n + 1)} className="grid h-9 w-9 place-items-center rounded-[6px] border border-line bg-surface text-lg font-medium">+</button>
          </div>
          <span className="text-sm text-muted">{beds} beds free</span>
        </div>
      )}

      <div className="mt-4">
        <Button disabled={busy} onClick={save}>{busy ? <Loader2 size={14} className="animate-spin" /> : null} Save availability</Button>
        {msg && <p role="status" className="mt-2 text-sm text-spruce">{msg}</p>}
      </div>

      <div className="mt-6 border-t border-line pt-4">
        <p className="mb-2 text-sm font-medium text-ink">Service details</p>
        <ServiceDetailsEditor facts={service.facts} isShelter={isShelter} />
      </div>
    </Panel>
  )
}

function ServiceDetailsEditor({ facts, isShelter }) {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(() => detailsFromFacts(facts))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  async function save() {
    setBusy(true); setMsg('')
    const body = detailsToBody(value)
    if (isShelter) delete body.accepting
    try {
      await api('/provider/service', { method: 'PATCH', body })
      setMsg('Saved. Caseworkers see the update now.')
      setOpen(false)
    } catch (e) { setMsg(e.message) } finally { setBusy(false) }
  }
  return (
    <div>
      <Button size="sm" variant="secondary" onClick={() => setOpen((x) => !x)}>{open ? 'Close' : 'Edit details'}</Button>
      {open && (
        <div className="mt-3">
          <ServiceDetailsForm value={value} onChange={setValue} onSubmit={save} busy={busy} submitLabel="Save details" />
        </div>
      )}
      {msg && <p role="status" className="mt-2 text-sm text-spruce">{msg}</p>}
    </div>
  )
}

function ActivityTab({ referrals }) {
  const done = referrals.filter((r) => r.status === 'completed' || r.status === 'declined')
  return (
    <Panel className="divide-y divide-line">
      {done.length === 0 && <EmptyState>No completed activity yet. Accepted and finished referrals appear here.</EmptyState>}
      {done.map((r) => (
        <div key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
          <span className="font-medium text-ink">{r.alias}</span>
          <span className="text-muted">{r.needs.map((n) => NEED[n]).join(', ')}</span>
          <span className="ml-auto font-tabular text-xs text-muted">{timeAgo(r.createdAt)}</span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${r.status === 'completed' ? 'bg-spruce-soft text-spruce' : 'bg-canvas text-muted'}`}>{r.status === 'completed' ? 'Done' : 'Declined'}</span>
        </div>
      ))}
    </Panel>
  )
}
