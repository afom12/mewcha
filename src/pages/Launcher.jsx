import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  MonitorPlay, Smartphone, LayoutDashboard, HeartHandshake, Phone, Building2, RotateCcw, ArrowRight, ShieldCheck,
  Stethoscope, BarChart3, Sparkles, Server, Users,
} from 'lucide-react'
import { api } from '../lib/api'
import { clearSessionKey } from '../lib/crypto'

// Grouped by who uses each part, so the system reads as one service rather than a wall of tiles.
const GROUPS = [
  { title: 'For her', views: [
    { to: '/phone', icon: Smartphone, title: 'Phone app', text: 'Opens as “Qen”, a working Ethiopian calendar. Private notes hide Mewcha behind her secret PIN. Works offline.' },
    { to: '/ussd', icon: Phone, title: 'Basic phone', text: 'A calendar service on *889# with PIN-locked reminders. No internet needed (simulated).' },
  ] },
  { title: 'For the people who help her', views: [
    { to: '/dashboard', icon: LayoutDashboard, title: 'Caseworker console', text: 'Alerts, encrypted cases, AI case brief, grants, safe houses and referrals.', login: 'hana' },
    { to: '/provider', icon: Stethoscope, title: 'Service providers', text: 'One-Stop Centre and legal aid see only what she agreed to share.', login: 'osc · legal' },
    { to: '/branch', icon: Building2, title: 'Partner service point', text: 'A code phrase at the counter opens a discreet case. Voucher codes redeemed here (simulated).', login: 'teller' },
  ] },
  { title: 'For the programme', views: [
    { to: '/admin', icon: BarChart3, title: 'Programme admin', text: 'Anonymous impact data, verified service directory, audit log.', login: 'admin' },
    { to: '/fund', icon: HeartHandshake, title: 'Community fund', text: 'How emergency and recovery grants are funded: small community contributions.' },
  ] },
  { title: 'For the community', views: [
    { to: '/volunteer', icon: Users, title: 'Volunteer network', text: 'Translators, trainers and mentors apply here. Review, in-person verification and safeguarding training before any match; never direct contact with women.' },
  ] },
]

export default function Launcher() {
  const [resetting, setResetting] = useState(false)
  const [health, setHealth] = useState(null)
  useEffect(() => { api('/health').then(setHealth).catch(() => setHealth({ ok: false })) }, [])

  async function reset() {
    setResetting(true)
    await api('/demo/reset', { method: 'POST' })
    clearSessionKey()
    setResetting(false)
  }

  return (
    <div className="paper min-h-full">
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:gap-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Biruh-Enat Hackathon 2026 · Track 01</p>
            <h1 className="mt-3 font-display text-5xl leading-[1.02] text-forest-950 sm:text-6xl">Mewcha <span className="am text-4xl text-forest-700 sm:text-5xl">መውጫ</span></h1>
            <p className="mt-4 text-lg leading-relaxed text-ink/80 sm:text-xl">
              Help hidden inside ordinary life. On her phone it is a calendar; behind one code it is a safe way to ask for help, reach every service she needs with her consent, receive emergency and recovery support, and build her own income.
            </p>
          </div>
          <Link to="/stage" className="group flex w-full shrink-0 items-center gap-3 rounded-xl bg-forest-900 px-6 py-5 text-sand-50 transition hover:bg-forest-800 sm:w-auto lg:mt-6">
            <MonitorPlay size={24} className="text-forest-200" />
            <span><span className="block font-semibold">Start presenter view</span><span className="text-xs text-forest-200">Survivor + any portal side by side</span></span>
            <ArrowRight size={18} className="transition group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 text-xs">
          <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ${health?.ok ? 'bg-forest-100 text-forest-700' : 'bg-danger-50 text-danger-700'}`}><Server size={13} /> API {health?.ok ? 'online' : health ? 'offline: run npm run dev' : '…'}</span>
          {health?.ok && <span className="flex items-center gap-1.5 rounded-full bg-sand-200 px-3 py-1 font-semibold text-ink/80"><Sparkles size={13} /> AI: {health.ai === 'gemini' ? 'Gemini' : 'offline engine'}</span>}
        </div>

        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-7">
            {GROUPS.map((g) => (
              <section key={g.title}>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{g.title}</h2>
                <ul className="mt-2 divide-y divide-sand-200 overflow-hidden rounded-xl border border-sand-200 bg-white">
                  {g.views.map((v) => (
                    <li key={v.to}>
                      <a href={v.to} target="_blank" rel="noreferrer" className="group flex items-start gap-4 px-4 py-4 transition hover:bg-sand-50 sm:px-5">
                        <v.icon size={20} className="mt-0.5 shrink-0 text-forest-700" />
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-ink">{v.title}</span>
                          <span className="mt-0.5 block text-sm text-muted">{v.text}</span>
                        </span>
                        {v.login && <span className="hidden shrink-0 self-center rounded bg-sand-100 px-2 py-0.5 font-mono text-[11px] text-ink/70 sm:block">{v.login}</span>}
                        <ArrowRight size={16} className="shrink-0 self-center text-muted transition group-hover:translate-x-0.5 group-hover:text-forest-700" />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <aside className="rounded-xl border border-sand-200 bg-white p-5 lg:sticky lg:top-6">
            <p className="text-sm font-semibold text-ink">Demo access</p>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Phone number</dt><dd className="font-mono">0900000001</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Notes PIN (ordinary)</dt><dd className="font-mono">1234</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Secret PIN (Mewcha)</dt><dd className="font-mono">5678</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Danger PIN (backwards)</dt><dd className="font-mono text-danger-700">4321</dd></div>
              <div className="flex justify-between border-t border-sand-200 pt-2"><dt className="text-muted">Staff password</dt><dd className="font-mono text-xs">Mewcha#2026</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Case-file key</dt><dd className="font-mono text-xs">mewcha-demo-key</dd></div>
            </dl>
            <button disabled={resetting} onClick={reset} className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-sand-300 text-sm font-medium text-ink hover:bg-sand-100">
              <RotateCcw size={14} className={resetting ? 'animate-spin' : ''} /> {resetting ? 'Resetting…' : 'Reset demo data'}
            </button>
          </aside>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 border-t border-sand-300 pt-8 text-sm md:grid-cols-3">
          <div><p className="font-semibold text-ink">Safe by design</p><p className="mt-1 text-muted">A real calendar with nothing fake to explain. The server decides the mode from the PIN; danger and normal look identical. Hold-for-help needs no PIN. Quick exit ends the session on the server.</p></div>
          <div><p className="font-semibold text-ink">Private by default</p><p className="mt-1 text-muted">Answers are encrypted on her phone. The case-file key is unwrapped only in the caseworker's browser. Providers see only what she consents to share.</p></div>
          <div><p className="font-semibold text-ink">Connected services</p><p className="mt-1 text-muted">One-Stop Centres, legal aid, health, counselling, safe houses and MoLS training, with referrals tracked to completion. She tells her story once.</p></div>
        </div>
        <p className="mt-10 flex items-center gap-2 text-xs text-muted"><ShieldCheck size={14} className="text-forest-700" /> Synthetic data only · every organisation and person shown is fictional · prototype: payments, USSD and SMS are simulated</p>
      </div>
    </div>
  )
}
