import { useEffect, useRef, useState } from 'react'
import {
  Inbox, Siren, Home as HomeIcon, Wallet, KeyRound, ShieldAlert, Phone, BadgeCheck, BedDouble, GraduationCap,
  Lock, Clock, Radio, PiggyBank, Ticket, Smartphone, Sprout, Sparkles, Loader2, Send, BookUser, LogOut, Unlock, AlertTriangle, CheckCircle2,
} from 'lucide-react'
import { api, useLive } from '../lib/api'
import { decryptBox, unwrapPrivateKey, saveSessionKey, loadSessionKey, clearSessionKey } from '../lib/crypto'
import { QUESTIONS } from '../lib/risk'
import { etb0, timeAgo, clock } from '../lib/i18n'
import { RiskBadge, StatusPill, Card, StatStrip } from '../components/ui'
import ProviderMatches from './ProviderMatches'
import HostPlacement from './HostPlacement'
import { NEED_TO_REFERRAL } from '../lib/matching'
import { CHANNEL_LABEL } from '../lib/labels'

const NAV = [
  { id: 'cases', label: 'Cases', icon: Inbox },
  { id: 'alerts', label: 'Alerts', icon: Siren },
  { id: 'directory', label: 'Service directory', icon: BookUser },
  { id: 'shelters', label: 'Safe houses', icon: HomeIcon },
]

export default function Dashboard({ me, logout }) {
  const [tab, setTab] = useState('cases')
  const [selectedId, setSelectedId] = useState(null)
  const scrollRef = useRef(null)
  // On smaller screens the open case sits above the queue, so bring it into view.
  const openCase = (id) => {
    setSelectedId(id); setTab('cases')
    if (window.innerWidth < 1280) scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const [privateKey, setPrivateKey] = useState(loadSessionKey)
  const [today] = useState(() => new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))
  const overview = useLive('/cw/overview', ['cases', 'alerts', 'fund', 'survivor'])
  const services = useLive('/cw/services', ['services'])
  const data = overview.data
  const openAlerts = data?.alerts.filter((a) => !a.acknowledged) ?? []
  useAlertSound(openAlerts)

  if (!data) return <div className="grid h-full place-items-center paper"><Loader2 className="animate-spin text-forest-700" /></div>
  const selected = selectedId ?? data.cases[0]?.id
  const s = data.stats
  const stats = [
    { label: 'New requests', value: s.newRequests, icon: Inbox },
    { label: 'Critical open', value: s.criticalOpen, icon: ShieldAlert, warn: true },
    { label: 'In safe houses', value: s.inShelter, icon: BedDouble },
    { label: 'Mewcha Fund', value: etb0(s.fund), icon: Wallet },
  ]

  return (
    <div className="flex h-full min-h-[560px] flex-col bg-sand-100 md:flex-row">
      <aside className="flex shrink-0 items-center gap-2 bg-forest-900 px-3 py-2 text-sand-50 md:w-16 md:flex-col md:items-stretch md:px-0 md:py-0 xl:w-60">
        <div className="md:pb-6 md:pt-7 md:text-center xl:px-6 xl:text-left">
          <p className="font-display text-xl leading-none md:hidden xl:block xl:text-[26px]">Mewcha</p>
          <p className="hidden font-display text-[26px] leading-none text-gold-500 md:block xl:hidden">M</p>
          <p className="mt-1.5 hidden text-xs text-forest-200 xl:block">Caseworker console</p>
        </div>
        <nav className="ml-auto flex gap-1 md:ml-0 md:block md:space-y-0.5 md:px-2 xl:px-3">
          {NAV.map((n) => {
            const badge = n.id === 'alerts' ? openAlerts.length : 0
            return (
              <button key={n.id} onClick={() => setTab(n.id)} title={n.label} aria-label={n.label}
                className={`relative flex items-center justify-center gap-3 rounded-lg p-2.5 text-sm transition md:w-full xl:justify-start xl:px-3 ${tab === n.id ? 'bg-sand-50 font-semibold text-forest-900' : 'text-sand-100 hover:bg-white/8'}`}>
                <n.icon size={17} className="shrink-0" /> <span className="hidden xl:inline">{n.label}</span>
                {badge > 0 && <span className="absolute -right-0.5 -top-1 rounded-full bg-danger-600 px-1.5 py-0.5 text-[10px] font-bold text-white xl:static xl:ml-auto xl:px-2 xl:text-[11px]">{badge}</span>}
              </button>
            )
          })}
          <button onClick={logout} title="Sign out" aria-label="Sign out" className="flex items-center justify-center rounded-lg p-2.5 text-sand-100 hover:bg-white/8 md:w-full xl:hidden"><LogOut size={17} /></button>
        </nav>
        <div className="mt-auto hidden space-y-3 p-5 text-xs xl:block">
          <div className="rounded-xl bg-white/6 p-3">
            <p className="flex items-center gap-1.5 font-semibold text-gold-100"><KeyRound size={13} /> End-to-end encryption</p>
            <p className="mt-1 leading-snug text-forest-200">{privateKey ? 'Case files unlocked in this tab only. The server stores ciphertext.' : 'Case files are locked.'}</p>
            {privateKey && <button onClick={() => { clearSessionKey(); setPrivateKey(null) }} className="mt-2 text-gold-100 underline">Lock case files</button>}
          </div>
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-gold-500 font-bold text-forest-950">{me.name[0]}</span>
            <div className="flex-1"><p className="font-semibold text-sand-50">{me.name}</p><p className="text-forest-200">Caseworker</p></div>
            <button onClick={logout} title="Sign out" className="rounded-md p-1.5 hover:bg-white/10"><LogOut size={15} /></button>
          </div>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-sand-200 bg-sand-50 px-4 py-3 sm:px-7 sm:py-4">
          <div>
            <h1 className="font-display text-xl text-forest-950 sm:text-2xl">{NAV.find((n) => n.id === tab).label}</h1>
            <p className="text-xs text-muted">{today}</p>
          </div>
          <span className="flex items-center gap-2 rounded-full bg-forest-100 px-3 py-1.5 text-xs font-semibold text-forest-700"><Radio size={13} className="animate-pulse" /> Live</span>
        </header>

        <div ref={scrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-4 sm:px-5 lg:space-y-5 lg:px-7 lg:py-5">
          {!privateKey && <KeyUnlock onUnlocked={setPrivateKey} />}
          {(data.requests ?? []).map((q) => (
            <div key={q.id} role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold-500 bg-gold-100 px-4 py-3 text-sm">
              <p><b>{REQUEST_LABEL[q.kind]}</b> · Case {q.caseId} ({q.name}) <span className="text-muted">· {timeAgo(q.createdAt)}</span></p>
              <button onClick={() => api(`/cw/requests/${q.id}/seen`, { method: 'POST' })} className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold">Mark as seen</button>
            </div>
          ))}
          {openAlerts.map((a) => (
            <div key={a.id} className="alert-pulse flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-danger-600 px-4 py-3.5 text-white sm:px-5 sm:py-4">
              <Siren size={26} className="hidden shrink-0 sm:block" />
              <div className="min-w-[200px] flex-1">
                <p className="font-semibold">Silent alert · {CHANNEL_LABEL[a.channel]} · Case {a.case_id} ({a.name})</p>
                <p className="text-sm text-danger-100">{a.detail} <span className="opacity-80">· {clock(a.ts)}</span></p>
                <p className="text-xs text-danger-100/80">Dashboard alert only. No automatic police or SMS dispatch.</p>
              </div>
              <button onClick={() => openCase(a.case_id)} className="rounded-lg bg-white/15 px-3 py-2 text-sm font-semibold hover:bg-white/25">Open case</button>
              <button onClick={() => api(`/cw/alerts/${a.id}/ack`, { method: 'POST' })} className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-danger-700 hover:bg-danger-50">Acknowledge</button>
            </div>
          ))}

          {tab === 'cases' && (
            <>
              <StatStrip items={stats.map((st) => ({ label: st.label, value: st.value, tone: st.warn ? 'warn' : undefined }))} />
              <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] xl:gap-5">
                <CaseList cases={data.cases} selected={selected} onSelect={openCase} />
                {selected && <CaseDetail key={selected} id={selected} privateKey={privateKey} services={services.data ?? []} />}
              </div>
            </>
          )}
          {tab === 'alerts' && <AlertsTab alerts={data.alerts} />}
          {tab === 'directory' && <DirectoryTab services={(services.data ?? []).filter((x) => x.type !== 'shelter')} />}
          {tab === 'shelters' && <SheltersTab services={(services.data ?? []).filter((x) => x.type === 'shelter')} />}
        </div>
      </main>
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
    } catch { setError('Wrong passphrase.') } finally { setBusy(false) }
  }
  return (
    <form onSubmit={unlock} className="flex flex-wrap items-center gap-3 rounded-2xl border border-gold-500/40 bg-gold-100 px-4 py-3.5 sm:px-5">
      <Lock size={20} className="text-gold-600" />
      <div className="min-w-[220px] flex-1">
        <p className="text-sm font-semibold text-forest-950">Case files are encrypted</p>
        <p className="text-xs text-muted">Enter the key passphrase to read answers on this device. Demo: <b className="font-mono">mewcha-demo-key</b></p>
      </div>
      <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Key passphrase" aria-label="Key passphrase"
        className="min-w-0 flex-1 rounded-lg border border-sand-300 bg-white px-3 py-2 text-sm outline-none focus:border-forest-600 sm:w-52 sm:flex-none" />
      <button disabled={busy || !pass} className="flex items-center gap-1.5 rounded-lg bg-forest-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
        {busy ? <Loader2 size={14} className="animate-spin" /> : <Unlock size={14} />} Unlock
      </button>
      {error && <p className="w-full text-xs text-danger-700">{error}</p>}
    </form>
  )
}

function CaseList({ cases, selected, onSelect }) {
  return (
    <Card className="overflow-hidden xl:sticky xl:top-0">
      <div className="border-b border-sand-200 px-5 py-3.5">
        <p className="font-semibold">Case queue</p>
        <p className="text-xs text-muted">Sorted by priority, most urgent first</p>
      </div>
      {cases.length === 0 && <p className="px-5 py-8 text-center text-sm text-muted">No open cases. New requests appear here the moment they arrive.</p>}
      <ul className="divide-y divide-sand-200">
        {cases.map((c) => (
          <li key={c.id}>
            <button onClick={() => onSelect(c.id)} className={`flex w-full items-center gap-3 px-4 py-3 sm:px-5 text-left transition ${selected === c.id ? 'bg-forest-100/70' : 'hover:bg-sand-50'}`}>
              <span className={`h-9 w-1 rounded-full ${{ critical: 'bg-danger-600', high: 'bg-clay-500', medium: 'bg-gold-500', low: 'bg-forest-200' }[c.level]}`} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><p className="truncate text-sm font-semibold">{c.name}</p><span className="text-[11px] text-muted">{c.id}</span></div>
                <p className="text-xs text-muted">{CHANNEL_LABEL[c.channel]} · {timeAgo(c.createdAt)}{c.recoveryPending ? <span className="ml-1.5 rounded bg-gold-100 px-1.5 text-[10px] font-semibold text-gold-600">Recovery request</span> : null}</p>
              </div>
              <div className="flex flex-col items-end gap-1"><RiskBadge level={c.level} /><StatusPill status={c.status} /></div>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  )
}

const PATH = [
  { id: 'new', label: 'Received' }, { id: 'contacted', label: 'Contacted' }, { id: 'supported', label: 'Grant' },
  { id: 'sheltered', label: 'Safe house' }, { id: 'training', label: 'Training' }, { id: 'independent', label: 'Independent' },
]

// Decrypts a case file in the browser. Simple states are derived; only the async work runs in an effect.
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

const REQUEST_LABEL = { sooner: 'She says she needs help sooner', update: 'She asked for an update', withdrawal: 'She withdrew a referral: tell the provider' }

function CaseDetail({ id, privateKey, services }) {
  const { data: c } = useLive(`/cw/cases/${id}`, ['cases', 'referrals', 'alerts'])
  const dec = useDecrypted(c?.encrypted, privateKey)
  const [error, setError] = useState('')
  // A provider chosen from the matches. It only pre-fills the referral form; consent is still required there.
  const [proposal, setProposal] = useState(null)
  if (!c) return <Card className="grid place-items-center p-10"><Loader2 className="animate-spin text-forest-700" /></Card>
  const stage = PATH.findIndex((p) => p.id === c.status)
  const act = async (path, body) => {
    setError('')
    try { await api(`/cw/cases/${c.id}/${path}`, { method: 'POST', body }) } catch (e) { setError(e.message) }
  }
  const shelters = services.filter((s) => s.type === 'shelter' && s.verified && s.capacity > 0)

  return (
    <Card className="flex min-w-0 flex-col overflow-hidden max-xl:order-first">
      <div className="flex items-start justify-between gap-3 border-b border-sand-200 px-4 py-4 sm:px-6">
        <div className="min-w-0">
          <p className="text-xs text-muted">Case {c.id} · via {CHANNEL_LABEL[c.channel]}{c.isCustomer ? ' · app user' : ' · no app account'}</p>
          <p className="font-display text-2xl text-forest-950">{c.name}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted"><Clock size={12} /> {c.safeTime ? `Safe to call: ${c.safeTime}` : 'No safe phone: do not call. She will make contact.'}</p>
        </div>
        <div className="text-right">
          <RiskBadge level={c.risk.level} size="lg" />
          {c.risk.score != null && <p className="mt-1.5 text-xs text-muted">Score {c.risk.score} / {c.risk.max}</p>}
        </div>
      </div>

      <div className="space-y-5 px-4 py-5 sm:px-6">
        <ol className="flex items-center">
          {PATH.map((p, i) => (
            <li key={p.id} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-1">
                <span className={`h-3 w-3 rounded-full ${i <= stage ? 'bg-forest-700' : 'border-2 border-sand-300 bg-white'}`} />
                <span className={`text-[9px] sm:text-[10px] ${i <= stage ? 'font-semibold text-forest-800' : 'text-muted'}`}>{p.label}</span>
              </div>
              {i < PATH.length - 1 && <span className={`mx-1 mb-4 h-0.5 flex-1 ${i < stage ? 'bg-forest-700' : 'bg-sand-300'}`} />}
            </li>
          ))}
        </ol>

        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted"><Lock size={12} /> Decrypted on this device</p>
          {dec.status === 'ok' && (
            <div className="rounded-xl bg-sand-50 p-3.5">
              <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-[13px] sm:grid-cols-2">
                {QUESTIONS.map((q) => {
                  const v = dec.data.answers?.[q.id]
                  const yes = v === true
                  return (
                    <li key={q.id} className="flex items-start gap-2">
                      <span className={`mt-0.5 rounded px-1.5 text-[10px] font-bold ${yes ? (q.critical ? 'bg-danger-600 text-white' : 'bg-clay-100 text-clay-700') : 'bg-sand-200 text-muted'}`}>{v === undefined ? 'N/A' : yes ? 'YES' : 'NO'}</span>
                      <span className={yes ? 'text-ink' : 'text-muted'}>{q.en}</span>
                    </li>
                  )
                })}
              </ul>
              {dec.data.note && <p className="mt-3 border-t border-sand-200 pt-2.5 text-[13px] italic text-ink">“{dec.data.note}”</p>}
            </div>
          )}
          {dec.status === 'none' && <p className="rounded-xl bg-danger-50 p-3.5 text-[13px] text-danger-700">No answers yet: this case came from a silent alert. Follow the safety plan; wait for her to make contact.</p>}
          {dec.status === 'locked' && <p className="rounded-xl bg-sand-50 p-3.5 text-[13px] text-muted">Answers are encrypted. Unlock case files above to read them.</p>}
          {dec.status === 'loading' && <p className="text-[13px] text-muted">Decrypting…</p>}
          {dec.status === 'error' && <p className="text-[13px] text-danger-700">Could not decrypt with this key.</p>}
        </div>

        <AiBrief c={c} dec={dec} onPropose={(serviceId, matched) => setProposal({ serviceId, needs: [...new Set(matched.map((m) => NEED_TO_REFERRAL[m]))], at: Date.now() })} />

        {error && <p className="flex items-center gap-1.5 rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700"><AlertTriangle size={15} /> {error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sand-200 px-3.5 py-2.5 text-[13px]">
          <span>{c.infoRequested ? 'Waiting for information from her. She sees this in her private area.' : 'Need something from her before you can continue?'}</span>
          <button onClick={() => act('info', { state: c.infoRequested ? 'received' : 'requested' })} className="rounded-lg border border-sand-300 px-3 py-1.5 text-xs font-semibold hover:bg-sand-100">{c.infoRequested ? 'Information received' : 'Mark information needed'}</button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ActionBox title="Safe call" icon={Phone} done={c.contacted} doneText="Call completed">
            <button onClick={() => act('contacted')} className="w-full rounded-lg bg-forest-800 py-2 text-sm font-semibold text-white hover:bg-forest-900">Mark call completed</button>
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
              <button disabled={c.status === 'training'} onClick={() => act('pathway', { status: 'training' })} className="flex-1 rounded-lg border border-forest-700 py-2 text-xs font-semibold text-forest-800 hover:bg-forest-100 disabled:opacity-40">MoLS skills training</button>
              <button onClick={() => act('pathway', { status: 'independent' })} className="flex-1 rounded-lg border border-forest-700 py-2 text-xs font-semibold text-forest-800 hover:bg-forest-100">Independent · close safely</button>
            </div>
          </ActionBox>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Timeline</p>
          <ul className="space-y-2 border-l-2 border-sand-200 pl-4">
            {c.events.slice(0, 8).map((e, i) => (
              <li key={i} className="relative text-[13px]">
                <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-forest-600" />
                {e.text} <span className="text-xs text-muted">· {e.actor} · {timeAgo(e.ts)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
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
  return (
    <div className="rounded-xl border border-forest-200 bg-gradient-to-b from-forest-100/50 to-white p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-[13px] font-semibold text-forest-900"><Sparkles size={15} className="text-gold-500" /> AI case assistant</p>
        <button disabled={!canRun || busy} onClick={() => run()} className="flex items-center gap-1.5 rounded-lg bg-forest-800 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">
          {busy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />} {brief ? 'Refresh brief' : 'Generate brief'}
        </button>
      </div>
      {!brief && <p className="mt-1.5 text-xs text-muted">Summarises the decrypted case and suggests next steps. It never decides priority, money or shelter. You do.</p>}
      {error && <p className="mt-2 text-xs text-danger-700">{error}</p>}
      {brief && (
        <div className="slide-in mt-3 space-y-3 text-[13px]">
          <p className="leading-relaxed">{brief.summary}</p>
          {brief.keySignals.length > 0 && (
            <ul className="space-y-1">{brief.keySignals.map((k, i) => <li key={i} className="flex gap-1.5 text-danger-700"><AlertTriangle size={13} className="mt-0.5 shrink-0" /> {k}</li>)}</ul>
          )}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Suggested next steps</p>
            <ol className="mt-1 list-decimal space-y-0.5 pl-5">{brief.suggestedSteps.map((s, i) => <li key={i}>{s}</li>)}</ol>
          </div>
          <div className="rounded-lg bg-white p-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Safe call opening (Amharic)</p>
            <p className="am mt-0.5 text-[14px]">{brief.callOpeningAm}</p>
          </div>
          <p className="text-[11px] text-muted">AI draft ({brief.engine === 'gemini' ? 'Gemini' : 'offline engine'}) · review before use · nothing is stored</p>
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
      <select value={id} onChange={(e) => setId(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-sand-300 bg-white px-2 text-sm" aria-label="Safe house">
        <option value="">Choose…</option>
        {shelters.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.area} ({s.capacity} beds)</option>)}
      </select>
      <button disabled={!id} onClick={() => onAssign(id)} className="rounded-lg bg-forest-800 px-3 py-2 text-sm font-semibold text-white disabled:bg-sand-300">Assign</button>
    </div>
  )
}

// All payouts are simulated in this prototype: no real money moves.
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
      <div className="min-w-0 rounded-xl border border-forest-200 bg-forest-100/50 p-3.5 sm:col-span-2">
        <p className="mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold"><Wallet size={14} /> Emergency grant</p>
        <p className="flex items-center gap-1.5 text-[13px] text-forest-700"><BadgeCheck size={15} /> {etb0(c.grant)} from the Mewcha Fund · {METHODS.find((m) => m.id === c.payout?.method)?.label}</p>
        {c.payout?.method === 'cash' && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-white p-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Voucher code</p>
              <p className="font-mono text-2xl font-semibold tracking-[0.3em] text-forest-950" data-testid="cash-code">{c.payout.code ?? '••••••'}</p>
            </div>
            <div className="min-w-[180px] flex-1 text-xs text-muted">Give it to her in the safe call, or in person. Any partner service point, 72 h. No account or ID needed.</div>
            <span className={`rounded-md px-2 py-1 text-[11px] font-bold ${code?.status === 'paid' ? 'bg-forest-700 text-white' : 'bg-gold-100 text-gold-600'}`}>{code?.status === 'paid' ? `Collected · ${code.branch}` : 'Waiting'}</span>
          </div>
        )}
        {c.payout?.method === 'mobile' && <p className="mt-1 text-xs text-muted">Sent to {c.payout.phoneMasked}</p>}
      </div>
    )
  }
  return (
    <div className="min-w-0 rounded-xl border border-sand-200 p-3.5 sm:col-span-2">
      <p className="mb-2.5 flex items-center gap-1.5 text-[13px] font-semibold"><Wallet size={14} /> Emergency grant <span className="font-normal text-muted">· simulated payout</span></p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {METHODS.map((m) => {
          const disabled = m.id === 'wallet' && !c.isCustomer
          return (
            <button key={m.id} disabled={disabled} onClick={() => setMethod(m.id)}
              className={`rounded-lg border p-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${method === m.id ? 'border-forest-700 bg-forest-100/60 ring-1 ring-forest-700' : 'border-sand-200 hover:bg-sand-50'}`}>
              <span className="flex items-center gap-1.5 text-[13px] font-semibold"><m.icon size={14} /> {m.label}</span>
              <span className="mt-0.5 block text-[11px] leading-snug text-muted">{disabled ? 'She has no app account.' : m.hint}</span>
            </button>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <select value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-32 rounded-lg border border-sand-300 bg-white px-2 text-sm" aria-label="Amount">
          {[1500, 3000, 5000].map((v) => <option key={v} value={v}>{v.toLocaleString()} ETB</option>)}
        </select>
        {method === 'mobile' && <input value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="Safe number, 09…" className="min-w-0 flex-1 rounded-lg border border-sand-300 px-3 text-sm outline-none" />}
        <button disabled={method === 'mobile' && !validPhone} onClick={() => onGrant({ amount, method, ...(method === 'mobile' ? { phone } : {}) })}
          className="ml-auto rounded-lg bg-forest-700 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800 hover:text-white disabled:bg-sand-300 disabled:text-muted">Approve grant</button>
      </div>
    </div>
  )
}

const REC_TONE = { pending: 'bg-gold-100 text-gold-600', approved: 'bg-forest-700 text-white', rejected: 'bg-sand-200 text-muted' }

// Recovery grants (rent, school costs, a small business...): she requests, a human decides.
function RecoveryBox({ c, onDecide }) {
  return (
    <div className="min-w-0 rounded-xl border border-sand-200 p-3.5 sm:col-span-2" data-testid="recovery-box">
      <p className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold"><Sprout size={14} /> Recovery grants <span className="font-normal text-muted">· requested by her, decided by you</span></p>
      {c.recovery.length === 0 && <p className="text-[13px] text-muted">No recovery requests yet. She can request support for rent, school costs, training or a small business from her private area.</p>}
      <ul className="space-y-1.5">
        {c.recovery.map((g) => (
          <li key={g.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg bg-sand-50 px-3 py-2 text-[13px]">
            <span className="min-w-[180px] flex-1"><b>{g.amount.toLocaleString()} ETB</b> · {g.purposeLabel}{g.note && <span className="block text-xs text-muted">“{g.note}”</span>}</span>
            {g.status === 'pending' ? (
              <span className="flex gap-2">
                <button onClick={() => onDecide(g.id, 'approved')} className="rounded-lg bg-forest-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-forest-800">Approve</button>
                <button onClick={() => onDecide(g.id, 'rejected')} className="rounded-lg border border-sand-300 px-3 py-1.5 text-xs font-semibold text-muted hover:text-danger-700">Reject</button>
              </span>
            ) : <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold capitalize ${REC_TONE[g.status]}`}>{g.status}{g.decidedBy ? ` · ${g.decidedBy}` : ''}</span>}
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
const REF_STATUS = { sent: 'bg-sand-200 text-ink', accepted: 'bg-gold-100 text-gold-600', completed: 'bg-forest-700 text-white', declined: 'bg-danger-50 text-danger-700', proposed: 'bg-gold-100 text-gold-600', consent_declined: 'bg-sand-200 text-muted', withdrawn: 'bg-danger-50 text-danger-700', cancelled: 'bg-sand-200 text-muted' }
const REF_LABEL = { proposed: 'Awaiting her consent', consent_declined: 'She did not agree', withdrawn: 'Withdrawn by her' }

// Consent-based referral: she chooses which services, and only a minimal summary is shared.
function Referrals({ c, services, dec, onError, proposal }) {
  const options = services.filter((s) => s.verified)
  const [open, setOpen] = useState(false)
  const [serviceId, setServiceId] = useState('')
  const [needs, setNeeds] = useState([])
  const [urgency, setUrgency] = useState('medium')
  const [summary, setSummary] = useState('')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [drafting, setDrafting] = useState(false)
  const svc = options.find((s) => s.id === serviceId)
  // A provider proposed from the matches opens the SAME form, pre-filled. Nothing is sent until she agrees.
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
  async function send(askInApp = false) {
    setBusy(true)
    try {
      await api(`/cw/cases/${c.id}/referrals`, { method: 'POST', body: { serviceId, needs, urgency, summary, consent: !askInApp, askInApp } })
      setOpen(false); setServiceId(''); setNeeds([]); setSummary(''); setConsent(false)
    } catch (e) { onError(e.message) } finally { setBusy(false) }
  }

  return (
    <div ref={boxRef} className="min-w-0 rounded-xl border border-sand-200 p-3.5 sm:col-span-2" data-testid="referrals">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[13px] font-semibold"><Send size={14} /> Referrals <span className="font-normal text-muted">· she tells her story once</span></p>
        {!open && <button onClick={() => setOpen(true)} className="rounded-lg border border-forest-700 px-3 py-1.5 text-xs font-semibold text-forest-800 hover:bg-forest-100">+ New referral</button>}
      </div>
      {c.referrals.length > 0 && (
        <ul className="mt-2.5 space-y-1.5">
          {c.referrals.map((r) => (
            <li key={r.id} className="flex items-center gap-3 rounded-lg bg-sand-50 px-3 py-2 text-[13px]">
              <span className="flex-1"><b>{r.serviceName}</b> <span className="text-muted">· {r.typeLabel}</span>{r.outcomeNote && <span className="block text-xs text-muted">“{r.outcomeNote}”</span>}</span>
              <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold capitalize ${REF_STATUS[r.status]}`}>{REF_LABEL[r.status] ?? r.status}</span>
              {r.status === 'accepted' && r.type === 'shelter' && !c.placements.some((p) => p.contact) && (
                <button onClick={() => api(`/cw/cases/${c.id}/referrals/${r.id}/arrived`, { method: 'POST' }).catch((e) => onError(e.message))} className="rounded-lg border border-forest-700 px-2 py-1 text-xs font-semibold text-forest-800">Record arrival</button>
              )}
              {r.status === 'proposed' && <button onClick={() => api(`/cw/cases/${c.id}/referrals/${r.id}/cancel`, { method: 'POST' }).catch((e) => onError(e.message))} className="text-xs font-semibold text-muted hover:text-danger-700">Cancel</button>}
            </li>
          ))}
        </ul>
      )}
      {open && (
        <div className="slide-in mt-3 space-y-3 rounded-lg bg-sand-50 p-3">
          {proposal && seen === proposal.at && serviceId === proposal.serviceId && (
            <p className="text-xs text-forest-800">Proposed from the matches. Explain it to her in the safe call; send only if she agrees.</p>
          )}
          <select value={serviceId} onChange={(e) => { setServiceId(e.target.value); setConsent(false); if (options.find((s) => s.id === e.target.value)?.type === 'shelter') setNeeds((x) => (x.includes('safety') ? x : [...x, 'safety'])) }} className="w-full rounded-lg border border-sand-300 bg-white px-2 py-2 text-sm" aria-label="Service">
            <option value="">Choose a verified service…</option>
            {options.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.area}{s.type === 'shelter' ? ` · shelter, ${s.capacity ?? '?'} free` : ''}</option>)}
          </select>
          <div className="flex flex-wrap gap-1.5">
            {NEEDS.map((n) => (
              <button key={n.id} onClick={() => setNeeds((x) => x.includes(n.id) ? x.filter((y) => y !== n.id) : [...x, n.id])}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${needs.includes(n.id) ? 'border-forest-800 bg-forest-800 text-white' : 'border-sand-300 bg-white text-muted'}`}>{n.label}</button>
            ))}
            <select value={urgency} onChange={(e) => setUrgency(e.target.value)} className="ml-auto rounded-full border border-sand-300 bg-white px-2 text-xs" aria-label="Urgency">
              <option value="high">Urgent</option><option value="medium">This week</option><option value="low">When possible</option>
            </select>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Shared summary (minimum needed)</span>
              <button onClick={draft} disabled={drafting} className="flex items-center gap-1 text-xs font-semibold text-forest-700 disabled:opacity-50">{drafting ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />} AI draft</button>
            </div>
            <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={2} maxLength={400} placeholder="Needs, children, language, safe contact time. No names of the abuser, no risk answers."
              className="mt-1 w-full resize-none rounded-lg border border-sand-300 bg-white p-2 text-[13px] outline-none focus:border-forest-600" />
          </div>
          <label className="flex items-start gap-2 text-[13px]">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-forest-800" />
            <span>She agreed to share this summary with <b>{svc?.name ?? 'this service'}</b>.</span>
          </label>
          <div className="flex justify-end gap-2">
            <button onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm text-muted">Cancel</button>
            {c.isCustomer && !consent && (
              <button disabled={!serviceId || !needs.length || summary.length < 10 || busy} onClick={() => send(true)} className="rounded-lg border border-forest-800 px-3 py-2 text-sm font-semibold text-forest-800 disabled:opacity-40">Ask her in the app first</button>
            )}
            <button disabled={!serviceId || !needs.length || summary.length < 10 || !consent || busy} onClick={() => send()}
              className="flex items-center gap-1.5 rounded-lg bg-forest-800 px-4 py-2 text-sm font-semibold text-white disabled:bg-sand-300">
              {busy && <Loader2 size={14} className="animate-spin" />} Send referral
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function ActionBox({ title, icon: Icon, done, doneText, children, wide }) {
  return (
    <div className={`min-w-0 rounded-xl border p-3.5 ${wide ? 'sm:col-span-2' : ''} ${done ? 'border-forest-200 bg-forest-100/50' : 'border-sand-200'}`}>
      <p className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold"><Icon size={14} /> {title}</p>
      {done ? <p className="flex items-center gap-1.5 text-[13px] text-forest-700"><BadgeCheck size={15} /> {doneText}</p> : children}
    </div>
  )
}

function AlertsTab({ alerts }) {
  return (
    <Card className="divide-y divide-sand-200">
      {alerts.length === 0 && <p className="p-6 text-sm text-muted">No alerts yet.</p>}
      {alerts.map((a) => (
        <div key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3.5 sm:px-5">
          <Siren size={18} className={a.acknowledged ? 'text-muted' : 'text-danger-600'} />
          <div className="min-w-[200px] flex-1"><p className="text-sm font-semibold">{a.name} · {CHANNEL_LABEL[a.channel]} · {a.case_id}</p><p className="text-xs text-muted">{a.detail}</p></div>
          <span className="text-xs text-muted">{clock(a.ts)}</span>
          <span className={`text-xs font-semibold ${a.acknowledged ? 'text-forest-700' : 'text-danger-600'}`}>{a.acknowledged ? `Acknowledged · ${a.ack_by}` : 'Open'}</span>
        </div>
      ))}
    </Card>
  )
}

const TYPE_LABEL = { one_stop: 'One-Stop Centre', legal: 'Legal aid', psychosocial: 'Counselling', health: 'Health care', livelihood: 'Skills & work' }

function DirectoryTab({ services }) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {services.map((s) => (
        <Card key={s.id} className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div><p className="text-xs font-semibold uppercase tracking-wider text-clay-600">{TYPE_LABEL[s.type]}</p><p className="font-display text-xl text-forest-950">{s.name}</p></div>
            {s.verified ? <span className="flex items-center gap-1 rounded-full bg-forest-100 px-2 py-0.5 text-[11px] font-semibold text-forest-700"><CheckCircle2 size={12} /> Verified</span>
              : <span className="rounded-full bg-sand-200 px-2 py-0.5 text-[11px] font-semibold text-muted">Not verified</span>}
          </div>
          <p className="mt-2 text-sm text-muted">{s.description}</p>
          <p className="mt-3 text-xs text-muted">{s.area} · {s.hours} · {s.phone}</p>
          <p className="text-xs text-muted">Languages: {s.languages}</p>
        </Card>
      ))}
    </div>
  )
}

function SheltersTab({ services }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {services.map((s) => (
        <Card key={s.id} className="p-5">
          <p className="text-xs text-muted">Code name</p>
          <p className="font-display text-2xl text-forest-950">{s.name}</p>
          <p className="text-sm text-muted">{s.area}</p>
          <p className="mt-4 text-sm"><span className="font-display text-2xl text-forest-800">{s.capacity}</span> beds free</p>
          <p className="mt-3 rounded-lg bg-sand-50 p-2 text-[11px] text-muted">Addresses are shared by phone only. They are never stored in the system.</p>
        </Card>
      ))}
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
