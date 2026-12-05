import { useEffect, useRef, useState } from 'react'
import {
  Inbox, BellRing, Send, Building2, ShieldCheck, Settings, Loader2, Lock, Unlock, Clock,
  Phone, BadgeCheck, BedDouble, GraduationCap, Wallet, PiggyBank, Ticket, Smartphone,
  Sprout, Sparkles, AlertTriangle, CheckCircle2, HeartPulse, Scale, Stethoscope, Users,
} from 'lucide-react'
import { api, useLive } from '../lib/api'
import { decryptBox, unwrapPrivateKey, saveSessionKey, loadSessionKey, clearSessionKey } from '../lib/crypto'
import { QUESTIONS } from '../lib/risk'
import { etb0, timeAgo, clock } from '../lib/i18n'
import { RiskBadge, RiskBar, StatusPill, Panel, Chip, Button, SlideOver, SkeletonRows, EmptyState } from '../components/ui'
import { DonutChart, MetricTile } from '../components/charts'
import StaffShell from '../components/StaffShell'
import ProviderMatches from './ProviderMatches'
import HostPlacement from './HostPlacement'
import { NEED_TO_REFERRAL } from '../lib/matching'
import { CHANNEL_LABEL } from '../lib/labels'

const REQUEST_LABEL = {
  sooner: 'She says she needs help sooner',
  update: 'She asked for an update',
  withdrawal: 'She withdrew a referral: tell the provider',
}

const NEED_ICONS = {
  health: Stethoscope, psychosocial: HeartPulse, legal: Scale, safety: ShieldCheck,
  livelihood: Sprout, children: Users, shelter: BedDouble,
}

export default function Dashboard({ me, logout }) {
  const [tab, setTab] = useState('cases')
  const [selectedId, setSelectedId] = useState(null)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [privateKey, setPrivateKey] = useState(loadSessionKey)

  const overview = useLive('/cw/overview', ['cases', 'alerts', 'fund', 'survivor'])
  const services = useLive('/cw/services', ['services'])
  const data = overview.data
  const openAlerts = data?.alerts.filter((a) => !a.acknowledged) ?? []
  useAlertSound(openAlerts)

  const nav = [
    { id: 'cases', label: 'Case queue', icon: Inbox, group: 'Work' },
    { id: 'alerts', label: 'Alerts', icon: BellRing, group: 'Work', badge: openAlerts.length },
    { id: 'referrals', label: 'Referrals', icon: Send, group: 'Work' },
    { id: 'providers', label: 'Providers', icon: Building2, group: 'Directory' },
    { id: 'safety', label: 'Safety plans', icon: ShieldCheck, group: 'Directory' },
  ]
  const bottomNav = [{ id: 'settings', label: 'Settings', icon: Settings }]

  if (!data) {
    return (
      <div className="grid h-full place-items-center bg-canvas">
        <Loader2 className="animate-spin text-spruce" size={24} />
      </div>
    )
  }

  const titles = {
    cases: 'Case queue', alerts: 'Alerts', referrals: 'Referrals',
    providers: 'Providers', safety: 'Safety plans', settings: 'Settings',
  }

  const selectedCase = data.cases.find((c) => c.id === selectedId)

  return (
    <StaffShell
      roleLabel="Caseworker"
      me={me}
      logout={logout}
      nav={nav}
      bottomNav={bottomNav}
      active={tab}
      onNavigate={setTab}
      title={titles[tab]}
      searchPlaceholder="Search cases"
      searchValue={search}
      onSearch={setSearch}
    >
      {tab === 'cases' && (
        <CasesView
          cases={data.cases}
          stats={data.stats}
          requests={data.requests ?? []}
          openAlerts={openAlerts}
          filter={filter}
          setFilter={setFilter}
          search={search}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onAck={(id) => api(`/cw/alerts/${id}/ack`, { method: 'POST' })}
          onSeenRequest={(id) => api(`/cw/requests/${id}/seen`, { method: 'POST' })}
        />
      )}
      {tab === 'alerts' && <AlertsTab alerts={data.alerts} onOpen={(id) => { setSelectedId(id); setTab('cases') }} />}
      {tab === 'referrals' && <ReferralsTab cases={data.cases} onOpen={(id) => { setSelectedId(id); setTab('cases') }} />}
      {tab === 'providers' && <DirectoryTab services={(services.data ?? []).filter((x) => x.type !== 'shelter')} />}
      {tab === 'safety' && <SheltersTab services={(services.data ?? []).filter((x) => x.type === 'shelter')} />}
      {tab === 'settings' && (
        <SettingsTab
          privateKey={privateKey}
          onUnlocked={setPrivateKey}
          onLock={() => { clearSessionKey(); setPrivateKey(null) }}
        />
      )}

      <SlideOver
        open={!!selectedId && tab === 'cases'}
        onClose={() => setSelectedId(null)}
        title={selectedCase?.name ?? 'Case'}
        subtitle={selectedCase ? `Case ${selectedCase.id} · via ${CHANNEL_LABEL[selectedCase.channel]}` : ''}
        width="max-w-2xl"
      >
        {selectedId && (
          <CaseDetail
            id={selectedId}
            privateKey={privateKey}
            services={services.data ?? []}
            onNeedUnlock={() => setTab('settings')}
          />
        )}
      </SlideOver>
    </StaffShell>
  )
}

function CasesView({ cases, stats, requests, openAlerts, filter, setFilter, search, selectedId, onSelect, onAck, onSeenRequest }) {
  const levels = ['all', 'critical', 'high', 'medium', 'low']
  const byRisk = cases.reduce((m, c) => ({ ...m, [c.level]: (m[c.level] ?? 0) + 1 }), {})
  const filtered = cases.filter((c) => {
    if (filter !== 'all' && c.level !== filter) return false
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q) || (CHANNEL_LABEL[c.channel] ?? '').toLowerCase().includes(q)
  })

  return (
    <div className="space-y-4">
      {requests.map((q) => (
        <div
          key={q.id}
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-marigold bg-marigold-soft px-4 py-3 text-sm"
        >
          <p>
            <b>{REQUEST_LABEL[q.kind]}</b> · Case {q.caseId} ({q.name}){' '}
            <span className="text-muted">· {timeAgo(q.createdAt)}</span>
          </p>
          <Button size="sm" variant="secondary" onClick={() => onSeenRequest(q.id)}>Mark as seen</Button>
        </div>
      ))}
      {openAlerts.map((a) => (
        <div
          key={a.id}
          className="anim-alert flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[10px] border border-risk-critical/30 bg-risk-critical-soft px-4 py-3.5"
          role="alert"
        >
          <BellRing size={20} strokeWidth={1.75} className="shrink-0 text-risk-critical" />
          <div className="min-w-[220px] flex-1">
            <p className="text-sm font-semibold text-risk-critical">Danger code used. Do not call. Follow the safety plan.</p>
            <p className="text-sm text-ink">{CHANNEL_LABEL[a.channel]} · Case {a.case_id} ({a.name}) · {a.detail}</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => onSelect(a.case_id)}>Open case</Button>
          <Button size="sm" variant="danger" onClick={() => onAck(a.id)}>Acknowledge</Button>
        </div>
      ))}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_280px]">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MetricTile label="New requests" value={stats?.newRequests ?? 0} />
          <MetricTile label="Critical open" value={stats?.criticalOpen ?? 0} tone="warn" />
          <MetricTile label="In safe houses" value={stats?.inShelter ?? 0} />
          <MetricTile label="Open alerts" value={openAlerts.length} tone={openAlerts.length ? 'warn' : undefined} />
        </div>
        <DonutChart
          title="Risk mix"
          data={byRisk}
          labels={{ critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' }}
          colors={['#B3261E', '#C2701A', '#2F6690', '#5B8A6A']}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {levels.map((l) => (
          <Chip key={l} active={filter === l} onClick={() => setFilter(l)} count={l === 'all' ? cases.length : cases.filter((c) => c.level === l).length}>
            {l === 'all' ? 'All' : l[0].toUpperCase() + l.slice(1)}
          </Chip>
        ))}
      </div>

      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                <th className="px-4 py-3 font-medium">Risk</th>
                <th className="px-4 py-3 font-medium">Case</th>
                <th className="px-4 py-3 font-medium">Need</th>
                <th className="px-4 py-3 font-medium">Channel</th>
                <th className="px-4 py-3 font-medium">Waiting</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <EmptyState>No open cases. New requests appear here right away.</EmptyState>
                  </td>
                </tr>
              )}
              {filtered.map((c) => {
                const NeedIcon = c.recoveryPending ? Sprout : Inbox
                return (
                  <tr
                    key={c.id}
                    onClick={() => onSelect(c.id)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(c.id) } }}
                    tabIndex={0}
                    className={`relative cursor-pointer border-b border-line last:border-0 transition ${selectedId === c.id ? 'bg-spruce-soft' : 'hover:bg-canvas'}`}
                  >
                    <td className="relative px-4 py-3">
                      <RiskBar level={c.level} />
                      <RiskBadge level={c.level} />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{c.name}</p>
                      <p className="font-tabular text-xs text-muted">{c.id}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-ink">
                        <NeedIcon size={16} strokeWidth={1.75} className="text-muted" />
                        {c.recoveryPending ? 'Recovery request' : 'Support request'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted">{CHANNEL_LABEL[c.channel]}</td>
                    <td className="px-4 py-3 font-tabular text-muted">{timeAgo(c.createdAt)}</td>
                    <td className="px-4 py-3"><StatusPill status={c.status} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}

function KeyUnlock({ onUnlocked }) {
  const [pass, setPass] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function unlock(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const { wrapped } = await api('/cw/key')
      const jwk = await unwrapPrivateKey(wrapped, pass)
      saveSessionKey(jwk); onUnlocked(jwk)
    } catch { setError('Wrong passphrase. Check the demo key and try again.') } finally { setBusy(false) }
  }
  return (
    <form onSubmit={unlock} className="flex flex-wrap items-center gap-3 rounded-[10px] border border-marigold/40 bg-marigold-soft px-4 py-3.5">
      <Lock size={20} strokeWidth={1.75} className="text-ink" />
      <div className="min-w-[220px] flex-1">
        <p className="text-sm font-medium text-ink">Case files are encrypted</p>
        <p className="text-xs text-muted">Enter the key passphrase to read answers on this device. Demo: <span className="font-mono">mewcha-demo-key</span></p>
      </div>
      <input
        type="password"
        value={pass}
        onChange={(e) => setPass(e.target.value)}
        placeholder="Key passphrase"
        aria-label="Key passphrase"
        className="h-10 min-w-0 flex-1 rounded-[6px] border border-line bg-surface px-3 text-sm outline-none focus:border-spruce sm:w-52 sm:flex-none"
      />
      <Button disabled={busy || !pass} type="submit">
        {busy ? <Loader2 size={14} className="animate-spin" /> : <Unlock size={14} strokeWidth={1.75} />} Unlock case files
      </Button>
      {error && <p className="w-full text-xs text-risk-critical">{error}</p>}
    </form>
  )
}

function SettingsTab({ privateKey, onUnlocked, onLock }) {
  return (
    <div className="space-y-4">
      <Panel className="p-5">
        <p className="font-display text-lg text-ink">Case file encryption</p>
        <p className="mt-1 text-sm text-muted">Answers are decrypted only in this browser. The server stores ciphertext.</p>
        <div className="mt-4">
          {privateKey ? (
            <div className="flex flex-wrap items-center gap-3">
              <p className="flex items-center gap-1.5 text-sm text-spruce"><BadgeCheck size={16} strokeWidth={1.75} /> Case files unlocked in this tab</p>
              <Button variant="secondary" size="sm" onClick={onLock}>Lock case files</Button>
            </div>
          ) : (
            <KeyUnlock onUnlocked={onUnlocked} />
          )}
        </div>
      </Panel>
    </div>
  )
}

const PATH = [
  { id: 'new', label: 'Received' }, { id: 'contacted', label: 'Contacted' }, { id: 'supported', label: 'Grant' },
  { id: 'sheltered', label: 'Safe house' }, { id: 'training', label: 'Training' }, { id: 'independent', label: 'Independent' },
]

function useDecrypted(box, privateKey) {
  const [result, setResult] = useState({ ct: null, status: 'loading' })
  const ct = box?.ct
  useEffect(() => {
    if (!box || !privateKey) return
    let alive = true
    decryptBox(box, privateKey)
      .then((data) => alive && setResult({ ct, status: 'ok', data }))
      .catch(() => alive && setResult({ ct, status: 'error' }))
    return () => { alive = false }
  }, [ct, privateKey]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!box) return { status: 'none' }
  if (!privateKey) return { status: 'locked' }
  return result.ct === ct ? result : { status: 'loading' }
}

function CaseDetail({ id, privateKey, services, onNeedUnlock }) {
  const { data: c } = useLive(`/cw/cases/${id}`, ['cases', 'referrals', 'alerts'])
  const dec = useDecrypted(c?.encrypted, privateKey)
  const [error, setError] = useState('')
  const [proposal, setProposal] = useState(null)
  if (!c) return <div className="grid place-items-center p-10"><Loader2 className="animate-spin text-spruce" /></div>
  const stage = PATH.findIndex((p) => p.id === c.status)
  const act = async (path, body) => {
    setError('')
    try { await api(`/cw/cases/${c.id}/${path}`, { method: 'POST', body }) } catch (e) { setError(e.message) }
  }
  const shelters = services.filter((s) => s.type === 'shelter' && s.verified && s.capacity > 0)

  return (
    <div className="space-y-5 px-5 py-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <Clock size={14} strokeWidth={1.75} />
            {c.safeTime ? `Safe to call: ${c.safeTime}` : 'No safe phone: do not call. She will make contact.'}
          </p>
        </div>
        <div className="text-right">
          <RiskBadge level={c.risk.level} size="lg" />
          {c.risk.score != null && <p className="mt-1 font-tabular text-xs text-muted">Score {c.risk.score} / {c.risk.max}</p>}
        </div>
      </div>

      <ol className="flex items-center">
        {PATH.map((p, i) => (
          <li key={p.id} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <span className={`h-2.5 w-2.5 rounded-full ${i <= stage ? 'bg-spruce' : 'border-2 border-line bg-surface'}`} />
              <span className={`text-[10px] ${i <= stage ? 'font-medium text-spruce' : 'text-muted'}`}>{p.label}</span>
            </div>
            {i < PATH.length - 1 && <span className={`mx-1 mb-4 h-px flex-1 ${i < stage ? 'bg-spruce' : 'bg-line'}`} />}
          </li>
        ))}
      </ol>

      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted"><Lock size={12} strokeWidth={1.75} /> Decrypted on this device</p>
        {dec.status === 'ok' && (
          <div className="rounded-[10px] border border-line bg-canvas p-3.5">
            <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-[13px] sm:grid-cols-2">
              {QUESTIONS.map((q) => {
                const v = dec.data.answers?.[q.id]
                const yes = v === true
                return (
                  <li key={q.id} className="flex items-start gap-2">
                    <span className={`mt-0.5 rounded px-1.5 text-[10px] font-semibold ${yes ? (q.critical ? 'bg-risk-critical text-white' : 'bg-risk-high-soft text-risk-high') : 'bg-line text-muted'}`}>
                      {v === undefined ? 'N/A' : yes ? 'Yes' : 'No'}
                    </span>
                    <span className={yes ? 'text-ink' : 'text-muted'}>{q.en}</span>
                  </li>
                )
              })}
            </ul>
            {dec.data.note && <p className="mt-3 border-t border-line pt-2.5 text-[13px] italic text-ink">“{dec.data.note}”</p>}
          </div>
        )}
        {dec.status === 'none' && <p className="rounded-[10px] bg-risk-critical-soft p-3.5 text-[13px] text-risk-critical">No answers yet: this case came from a silent alert. Follow the safety plan; wait for her to make contact.</p>}
        {dec.status === 'locked' && (
          <div className="rounded-[10px] border border-line bg-canvas p-3.5 text-[13px] text-muted">
            Answers are encrypted. <button type="button" onClick={onNeedUnlock} className="font-medium text-spruce underline">Unlock case files in Settings</button>.
          </div>
        )}
        {dec.status === 'loading' && <p className="text-[13px] text-muted">Decrypting…</p>}
        {dec.status === 'error' && <p className="text-[13px] text-risk-critical">Could not decrypt with this key.</p>}
      </div>

      <AiBrief c={c} dec={dec} onPropose={(serviceId, matched) => setProposal({ serviceId, needs: [...new Set(matched.map((m) => NEED_TO_REFERRAL[m]))], at: Date.now() })} />

      {error && <p className="flex items-center gap-1.5 rounded-[6px] bg-risk-critical-soft px-3 py-2 text-sm text-risk-critical"><AlertTriangle size={15} strokeWidth={1.75} /> {error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-line px-3.5 py-2.5 text-[13px]">
        <span>{c.infoRequested ? 'Waiting for information from her. She sees this in her private area.' : 'Need something from her before you can continue?'}</span>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => act('info', { state: c.infoRequested ? 'received' : 'requested' })}
        >
          {c.infoRequested ? 'Information received' : 'Mark information needed'}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ActionBox title="Safe call" icon={Phone} done={c.contacted} doneText="Call completed">
          <Button className="w-full" onClick={() => act('contacted')}>Mark call completed</Button>
        </ActionBox>
        <ActionBox title="Safe house" icon={BedDouble} done={!!c.shelter} doneText={c.shelter ? `“${c.shelter.name}”, ${c.shelter.area}` : ''}>
          <ShelterPicker shelters={shelters} onAssign={(serviceId) => act('shelter', { serviceId })} />
        </ActionBox>
        <HostPlacement key={c.id} c={c} />
        <GrantBox c={c} onGrant={(body) => act('grant', body)} />
        <RecoveryBox c={c} onDecide={(rid, decision) => act(`recovery/${rid}`, { decision })} />
        <Referrals c={c} services={services} dec={dec} onError={setError} proposal={proposal} />
        <ActionBox wide title="Path to independence" icon={GraduationCap} done={c.status === 'independent'} doneText="Case closed safely">
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" disabled={c.status === 'training'} onClick={() => act('pathway', { status: 'training' })}>MoLS skills training</Button>
            <Button variant="secondary" className="flex-1" onClick={() => act('pathway', { status: 'independent' })}>Independent · close safely</Button>
          </div>
        </ActionBox>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium text-muted">Timeline</p>
        <ul className="space-y-2 border-l border-line pl-4">
          {c.events.slice(0, 8).map((e, i) => (
            <li key={i} className="relative text-[13px]">
              <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-spruce" />
              {e.text} <span className="text-xs text-muted">· {e.actor} · {timeAgo(e.ts)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function AiBrief({ c, dec, onPropose }) {
  const [brief, setBrief] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({ area: '', language: '' })
  const canRun = dec.status === 'ok' || dec.status === 'none'
  async function run(f = filters) {
    setBusy(true); setError('')
    try {
      const body = dec.status === 'ok' ? { answers: dec.data.answers ?? {}, note: dec.data.note ?? '' } : {}
      if (f.area) body.area = f.area
      if (f.language) body.language = f.language
      setBrief(await api(`/cw/cases/${c.id}/ai-brief`, { method: 'POST', body }))
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  const topMatches = brief?.matches?.recommended?.slice(0, 3) ?? []

  return (
    <div className="rounded-[10px] border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
          <Sparkles size={16} strokeWidth={1.75} className="text-marigold" /> AI suggestion
        </p>
        <Button size="sm" disabled={!canRun || busy} onClick={() => run()}>
          {busy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} strokeWidth={1.75} />}
          {brief ? 'Refresh' : 'Generate brief'}
        </Button>
      </div>
      {!brief && !busy && <p className="mt-1.5 text-xs text-muted">Summarises the decrypted case and ranks providers. It never decides priority, money or shelter.</p>}
      {error && <p className="mt-2 text-xs text-risk-critical">{error}</p>}
      {busy && !brief && <SkeletonRows rows={3} />}
      {brief && (
        <div className="mt-3 space-y-3 text-[13px]">
          <p className="leading-relaxed text-ink">{brief.summary}</p>
          {brief.keySignals.length > 0 && (
            <ul className="space-y-1">
              {brief.keySignals.map((k, i) => (
                <li key={i} className="flex gap-1.5 text-risk-critical"><AlertTriangle size={13} strokeWidth={1.75} className="mt-0.5 shrink-0" /> {k}</li>
              ))}
            </ul>
          )}
          {topMatches.length > 0 && (
            <ul className="divide-y divide-line rounded-[10px] border border-line">
              {topMatches.map((p) => {
                const Icon = NEED_ICONS[p.matching?.[0]] ?? Building2
                return (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                    <Icon size={16} strokeWidth={1.75} className="shrink-0 text-spruce" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-ink">{p.name}</p>
                      <p className="text-xs text-muted">{p.reasons?.[0] ?? p.matchingLabels?.join(', ')}</p>
                    </div>
                    <span className="text-xs text-muted">{p.type === 'shelter' ? `${p.capacity} free` : 'Accepting'}</span>
                    {p.type !== 'shelter' && (
                      <Button size="sm" onClick={() => onPropose(p.id, p.matching)}>Refer</Button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
          <p className="text-xs text-muted">Suggested by AI. You decide.</p>
          <div className="rounded-[6px] bg-canvas p-2.5">
            <p className="text-xs font-medium text-muted">Safe call opening (Amharic)</p>
            <p className="am mt-0.5 text-[14px]">{brief.callOpeningAm}</p>
          </div>
          <ProviderMatches brief={brief} filters={filters} busy={busy} onFilters={(f) => { setFilters(f); run(f) }} onPropose={onPropose} />
        </div>
      )}
    </div>
  )
}

function ShelterPicker({ shelters, onAssign }) {
  const [id, setId] = useState('')
  return (
    <div className="flex gap-2">
      <select value={id} onChange={(e) => setId(e.target.value)} className="h-10 min-w-0 flex-1 rounded-[6px] border border-line bg-surface px-2 text-sm" aria-label="Safe house">
        <option value="">Choose…</option>
        {shelters.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.area} ({s.capacity} beds)</option>)}
      </select>
      <Button disabled={!id} onClick={() => onAssign(id)}>Assign</Button>
    </div>
  )
}

const METHODS = [
  { id: 'wallet', label: 'Assistance wallet', icon: PiggyBank, hint: 'Appears in her private assistance wallet.' },
  { id: 'cash', label: 'Voucher code', icon: Ticket, hint: 'No phone or account needed. Any partner service point, 72 h.' },
  { id: 'mobile', label: 'Mobile money', icon: Smartphone, hint: 'To a number she says is safe (e.g. telebirr).' },
]

function GrantBox({ c, onGrant }) {
  const [method, setMethod] = useState(c.isCustomer ? 'wallet' : 'cash')
  const [amount, setAmount] = useState(3000)
  const [phone, setPhone] = useState('')
  const validPhone = /^0?[79]\d{8}$/.test(phone)

  if (c.grant) {
    const code = c.cashCode
    return (
      <div className="min-w-0 rounded-[10px] border border-spruce/25 bg-spruce-soft p-3.5 sm:col-span-2">
        <p className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium"><Wallet size={14} strokeWidth={1.75} /> Emergency grant</p>
        <p className="flex items-center gap-1.5 text-[13px] text-spruce"><BadgeCheck size={15} strokeWidth={1.75} /> {etb0(c.grant)} from the Mewcha Fund · {METHODS.find((m) => m.id === c.payout?.method)?.label}</p>
        {c.payout?.method === 'cash' && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[6px] bg-surface p-3">
            <div>
              <p className="text-[10px] font-medium text-muted">Voucher code</p>
              <p className="font-mono text-2xl font-semibold tracking-[0.3em] text-ink" data-testid="cash-code">{c.payout.code ?? '••••••'}</p>
            </div>
            <div className="min-w-[180px] flex-1 text-xs text-muted">Give it to her in the safe call, or in person. Any partner service point, 72 h.</div>
            <span className={`rounded-full px-2 py-1 text-[11px] font-medium ${code?.status === 'paid' ? 'bg-spruce text-white' : 'bg-marigold-soft text-ink'}`}>{code?.status === 'paid' ? `Collected · ${code.branch}` : 'Waiting'}</span>
          </div>
        )}
        {c.payout?.method === 'mobile' && <p className="mt-1 text-xs text-muted">Sent to {c.payout.phoneMasked}</p>}
      </div>
    )
  }
  return (
    <div className="min-w-0 rounded-[10px] border border-line p-3.5 sm:col-span-2">
      <p className="mb-2.5 flex items-center gap-1.5 text-[13px] font-medium"><Wallet size={14} strokeWidth={1.75} /> Emergency grant <span className="font-normal text-muted">· simulated payout</span></p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {METHODS.map((m) => {
          const disabled = m.id === 'wallet' && !c.isCustomer
          return (
            <button key={m.id} type="button" disabled={disabled} onClick={() => setMethod(m.id)}
              className={`rounded-[6px] border p-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${method === m.id ? 'border-spruce bg-spruce-soft ring-1 ring-spruce' : 'border-line hover:bg-canvas'}`}>
              <span className="flex items-center gap-1.5 text-[13px] font-medium"><m.icon size={14} strokeWidth={1.75} /> {m.label}</span>
              <span className="mt-0.5 block text-[11px] leading-snug text-muted">{disabled ? 'She has no app account.' : m.hint}</span>
            </button>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <select value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="h-10 w-32 rounded-[6px] border border-line bg-surface px-2 text-sm" aria-label="Amount">
          {[1500, 3000, 5000].map((v) => <option key={v} value={v}>{v.toLocaleString()} ETB</option>)}
        </select>
        {method === 'mobile' && <input value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="Safe number, 09…" className="h-10 min-w-0 flex-1 rounded-[6px] border border-line px-3 text-sm outline-none" />}
        <Button className="ml-auto" disabled={method === 'mobile' && !validPhone} onClick={() => onGrant({ amount, method, ...(method === 'mobile' ? { phone } : {}) })}>
          Approve grant
        </Button>
      </div>
    </div>
  )
}

const REC_TONE = { pending: 'bg-marigold-soft text-ink', approved: 'bg-spruce text-white', rejected: 'bg-canvas text-muted' }

function RecoveryBox({ c, onDecide }) {
  return (
    <div className="min-w-0 rounded-[10px] border border-line p-3.5 sm:col-span-2" data-testid="recovery-box">
      <p className="mb-2 flex items-center gap-1.5 text-[13px] font-medium"><Sprout size={14} strokeWidth={1.75} /> Recovery grants <span className="font-normal text-muted">· requested by her, decided by you</span></p>
      {c.recovery.length === 0 && <p className="text-[13px] text-muted">No recovery requests yet. She can request support for rent, school costs, training or a small business from her private area.</p>}
      <ul className="space-y-1.5">
        {c.recovery.map((g) => (
          <li key={g.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[6px] bg-canvas px-3 py-2 text-[13px]">
            <span className="min-w-[180px] flex-1"><b>{g.amount.toLocaleString()} ETB</b> · {g.purposeLabel}{g.note && <span className="block text-xs text-muted">“{g.note}”</span>}</span>
            {g.status === 'pending' ? (
              <span className="flex gap-2">
                <Button size="sm" onClick={() => onDecide(g.id, 'approved')}>Approve</Button>
                <Button size="sm" variant="secondary" onClick={() => onDecide(g.id, 'rejected')}>Reject</Button>
              </span>
            ) : <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${REC_TONE[g.status]}`}>{g.status}{g.decidedBy ? ` · ${g.decidedBy}` : ''}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}

const NEEDS = [
  { id: 'health', label: 'Health' }, { id: 'psychosocial', label: 'Counselling' }, { id: 'legal', label: 'Legal' },
  { id: 'safety', label: 'Safety' }, { id: 'livelihood', label: 'Livelihood' }, { id: 'children', label: 'Children' },
]
const REF_STATUS = { sent: 'bg-canvas text-ink', accepted: 'bg-marigold-soft text-ink', completed: 'bg-spruce text-white', declined: 'bg-risk-critical-soft text-risk-critical' }

function Referrals({ c, services, dec, onError, proposal }) {
  const options = services.filter((s) => s.verified && s.type !== 'shelter')
  const [open, setOpen] = useState(false)
  const [serviceId, setServiceId] = useState('')
  const [needs, setNeeds] = useState([])
  const [urgency, setUrgency] = useState('medium')
  const [summary, setSummary] = useState('')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [drafting, setDrafting] = useState(false)
  const svc = options.find((s) => s.id === serviceId)
  const [seen, setSeen] = useState(null)
  const boxRef = useRef(null)
  useEffect(() => { if (seen) boxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }, [seen])
  if (proposal && proposal.at !== seen) {
    setSeen(proposal.at)
    setOpen(true); setServiceId(proposal.serviceId); setNeeds(proposal.needs); setConsent(false)
  }

  async function draft() {
    setDrafting(true)
    try {
      const body = dec.status === 'ok' ? { answers: dec.data.answers ?? {}, note: dec.data.note ?? '' } : {}
      const b = await api(`/cw/cases/${c.id}/ai-brief`, { method: 'POST', body })
      setSummary(b.referralSummary)
    } catch (e) { onError(e.message) } finally { setDrafting(false) }
  }
  async function send() {
    setBusy(true)
    try {
      await api(`/cw/cases/${c.id}/referrals`, { method: 'POST', body: { serviceId, needs, urgency, summary, consent } })
      setOpen(false); setServiceId(''); setNeeds([]); setSummary(''); setConsent(false)
    } catch (e) { onError(e.message) } finally { setBusy(false) }
  }

  return (
    <div ref={boxRef} className="min-w-0 rounded-[10px] border border-line p-3.5 sm:col-span-2" data-testid="referrals">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[13px] font-medium"><Send size={14} strokeWidth={1.75} /> Referrals <span className="font-normal text-muted">· she tells her story once</span></p>
        {!open && <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>New referral</Button>}
      </div>
      {c.referrals.length > 0 && (
        <ul className="mt-2.5 space-y-1.5">
          {c.referrals.map((r) => (
            <li key={r.id} className="flex items-center gap-3 rounded-[6px] bg-canvas px-3 py-2 text-[13px]">
              <span className="flex-1"><b>{r.serviceName}</b> <span className="text-muted">· {r.typeLabel}</span>{r.outcomeNote && <span className="block text-xs text-muted">“{r.outcomeNote}”</span>}</span>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${REF_STATUS[r.status]}`}>{r.status}</span>
            </li>
          ))}
        </ul>
      )}
      {open && (
        <div className="mt-3 space-y-3 rounded-[6px] bg-canvas p-3">
          {proposal && seen === proposal.at && serviceId === proposal.serviceId && (
            <p className="text-xs text-spruce">Proposed from the matches. Explain it to her in the safe call; send only if she agrees.</p>
          )}
          <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} className="h-10 w-full rounded-[6px] border border-line bg-surface px-2 text-sm" aria-label="Service">
            <option value="">Choose a verified service…</option>
            {options.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.area}</option>)}
          </select>
          <div className="flex flex-wrap gap-1.5">
            {NEEDS.map((n) => (
              <button key={n.id} type="button" onClick={() => setNeeds((x) => x.includes(n.id) ? x.filter((y) => y !== n.id) : [...x, n.id])}
                className={`rounded-full border px-3 py-1 text-xs font-medium ${needs.includes(n.id) ? 'border-spruce bg-spruce text-white' : 'border-line bg-surface text-muted'}`}>{n.label}</button>
            ))}
            <select value={urgency} onChange={(e) => setUrgency(e.target.value)} className="ml-auto h-8 rounded-full border border-line bg-surface px-2 text-xs" aria-label="Urgency">
              <option value="high">Urgent</option><option value="medium">This week</option><option value="low">When possible</option>
            </select>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Shared summary (minimum needed)</span>
              <button type="button" onClick={draft} disabled={drafting} className="flex items-center gap-1 text-xs font-medium text-spruce disabled:opacity-50">
                {drafting ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} strokeWidth={1.75} />} AI draft
              </button>
            </div>
            <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={2} maxLength={400} placeholder="Needs, children, language, safe contact time. No names of the abuser, no risk answers."
              className="mt-1 w-full resize-none rounded-[6px] border border-line bg-surface p-2 text-[13px] outline-none focus:border-spruce" />
          </div>
          <label className="flex items-start gap-2 text-[13px]">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-spruce" />
            <span>She agreed to share this summary with <b>{svc?.name ?? 'this service'}</b>.</span>
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={!serviceId || !needs.length || summary.length < 10 || !consent || busy} onClick={send}>
              {busy && <Loader2 size={14} className="animate-spin" />} Send referral
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function ActionBox({ title, icon: Icon, done, doneText, children, wide }) {
  return (
    <div className={`min-w-0 rounded-[10px] border p-3.5 ${wide ? 'sm:col-span-2' : ''} ${done ? 'border-spruce/25 bg-spruce-soft' : 'border-line'}`}>
      <p className="mb-2 flex items-center gap-1.5 text-[13px] font-medium"><Icon size={14} strokeWidth={1.75} /> {title}</p>
      {done ? <p className="flex items-center gap-1.5 text-[13px] text-spruce"><BadgeCheck size={15} strokeWidth={1.75} /> {doneText}</p> : children}
    </div>
  )
}

function AlertsTab({ alerts, onOpen }) {
  return (
    <Panel className="divide-y divide-line">
      {alerts.length === 0 && <EmptyState>No alerts yet. Danger codes and hold-for-help appear here.</EmptyState>}
      {alerts.map((a) => (
        <div key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3.5 sm:px-5">
          <BellRing size={18} strokeWidth={1.75} className={a.acknowledged ? 'text-muted' : 'text-risk-critical'} />
          <button type="button" onClick={() => onOpen(a.case_id)} className="min-w-[200px] flex-1 text-left">
            <p className="text-sm font-medium">{a.name} · {CHANNEL_LABEL[a.channel]} · {a.case_id}</p>
            <p className="text-xs text-muted">{a.detail}</p>
          </button>
          <span className="font-tabular text-xs text-muted">{clock(a.ts)}</span>
          <span className={`text-xs font-medium ${a.acknowledged ? 'text-spruce' : 'text-risk-critical'}`}>{a.acknowledged ? `Acknowledged · ${a.ack_by}` : 'Open'}</span>
        </div>
      ))}
    </Panel>
  )
}

function ReferralsTab({ cases, onOpen }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Referrals are sent from a case after she agrees. Open a case to review or send one.</p>
      <Panel className="overflow-hidden">
        {cases.length === 0 && <EmptyState>No open cases. New requests appear here right away.</EmptyState>}
        <ul className="divide-y divide-line">
          {cases.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => onOpen(c.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-canvas">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink">{c.name}</p>
                  <p className="font-tabular text-xs text-muted">{c.id} · {CHANNEL_LABEL[c.channel]} · {timeAgo(c.createdAt)}</p>
                </div>
                <RiskBadge level={c.level} />
                <StatusPill status={c.status} />
              </button>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}

const TYPE_LABEL = { one_stop: 'One-Stop Centre', legal: 'Legal aid', psychosocial: 'Counselling', health: 'Health care', livelihood: 'Skills & work' }

function DirectoryTab({ services }) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-line bg-surface">
      <table className="w-full min-w-[620px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-muted">
            <th className="px-4 py-3 font-medium">Service</th>
            <th className="px-4 py-3 font-medium">Type</th>
            <th className="px-4 py-3 font-medium">Area</th>
            <th className="px-4 py-3 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {services.map((s) => (
            <tr key={s.id} className="border-b border-line last:border-0">
              <td className="px-4 py-3">
                <p className="font-medium text-ink">{s.name}</p>
                <p className="text-xs text-muted">{s.hours} · {s.phone}</p>
              </td>
              <td className="px-4 py-3 text-muted">{TYPE_LABEL[s.type]}</td>
              <td className="px-4 py-3 text-muted">{s.area}</td>
              <td className="px-4 py-3">
                {s.verified
                  ? <span className="inline-flex items-center gap-1 rounded-full bg-spruce-soft px-2 py-0.5 text-[11px] font-medium text-spruce"><CheckCircle2 size={12} strokeWidth={1.75} /> Verified</span>
                  : <span className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-medium text-muted">Not verified</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SheltersTab({ services }) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-line bg-surface">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-muted">
            <th className="px-4 py-3 font-medium">Code name</th>
            <th className="px-4 py-3 font-medium">Area</th>
            <th className="px-4 py-3 font-medium">Beds free</th>
          </tr>
        </thead>
        <tbody>
          {services.map((s) => (
            <tr key={s.id} className="border-b border-line last:border-0">
              <td className="px-4 py-3 font-medium">{s.name}</td>
              <td className="px-4 py-3 text-muted">{s.area}</td>
              <td className="px-4 py-3 font-tabular font-semibold text-spruce">{s.capacity}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-line px-4 py-3 text-xs text-muted">Addresses are shared by phone only. They are never stored in the system.</p>
    </div>
  )
}

function useAlertSound(openAlerts) {
  const seen = useRef(null)
  useEffect(() => {
    if (seen.current === null) { seen.current = new Set(openAlerts.map((a) => a.id)); return }
    const fresh = openAlerts.filter((a) => !seen.current.has(a.id))
    fresh.forEach((a) => seen.current.add(a.id))
    if (!fresh.length) return
    try {
      const ctx = new AudioContext()
      ;[880, 660].forEach((f, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain()
        o.frequency.value = f; o.connect(g); g.connect(ctx.destination)
        g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.22)
        g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.22 + 0.02)
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.22 + 0.2)
        o.start(ctx.currentTime + i * 0.22); o.stop(ctx.currentTime + i * 0.22 + 0.22)
      })
    } catch { /* audio needs one click on the page first */ }
  }, [openAlerts])
}
