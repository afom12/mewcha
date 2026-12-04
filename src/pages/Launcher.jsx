import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  MonitorPlay, Smartphone, LayoutDashboard, HeartHandshake, Phone, Building2, RotateCcw, ArrowRight, ShieldCheck,
  Stethoscope, BarChart3, Sparkles, Server,
} from 'lucide-react'
import { api } from '../lib/api'
import { clearSessionKey } from '../lib/crypto'

const VIEWS = [
  { to: '/phone', icon: Smartphone, title: 'Survivor · mobile app', text: 'Hidden area, 3 PINs, help form, AI help guide, quick exit.' },
  { to: '/ussd', icon: Phone, title: 'Survivor · basic phone', text: 'Simulated USSD menu (*889#), aggregator request format. No internet needed.' },
  { to: '/dashboard', icon: LayoutDashboard, title: 'Caseworker console', text: 'Live alerts, encrypted cases, AI brief, grants, referrals.', login: 'hana' },
  { to: '/provider', icon: Stethoscope, title: 'Service provider portal', text: 'One-Stop Centre / legal aid accept and complete referrals.', login: 'osc · legal' },
  { to: '/branch', icon: Building2, title: 'Partner service point', text: 'Discreet referral from the code phrase; redeem voucher codes (simulated).', login: 'teller' },
  { to: '/admin', icon: BarChart3, title: 'Programme admin', text: 'Anonymous impact data, verified directory, audit log.', login: 'admin' },
  { to: '/fund', icon: HeartHandshake, title: 'Round-up fund', text: 'Customers give a few birr per purchase to the emergency fund.' },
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
              A way out, behind an ordinary-looking banking screen. Safe help-seeking, consent-based referrals to every service she needs, an assistance wallet for emergency and recovery grants, and a path to her own income.
            </p>
          </div>
          <Link to="/stage" className="group flex w-full shrink-0 items-center gap-3 rounded-2xl bg-forest-900 px-6 py-5 sm:w-auto lg:mt-6 text-sand-50 shadow-lg transition hover:bg-forest-800">
            <MonitorPlay size={26} className="text-gold-500" />
            <span><span className="block font-semibold">Start presenter view</span><span className="text-xs text-forest-200">Survivor + any portal side by side</span></span>
            <ArrowRight size={18} className="transition group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 text-xs">
          <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ${health?.ok ? 'bg-forest-100 text-forest-700' : 'bg-danger-50 text-danger-700'}`}><Server size={13} /> API {health?.ok ? 'online' : health ? 'offline: run npm run dev' : '…'}</span>
          {health?.ok && <span className="flex items-center gap-1.5 rounded-full bg-gold-100 px-3 py-1 font-semibold text-gold-600"><Sparkles size={13} /> AI: {health.ai === 'gemini' ? 'Gemini' : 'offline engine'}</span>}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VIEWS.map((v) => (
            <a key={v.to} href={v.to} target="_blank" rel="noreferrer" className="group rounded-2xl border border-sand-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-forest-200 hover:shadow-md">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-forest-100 text-forest-800"><v.icon size={20} /></span>
              <p className="mt-4 font-semibold text-forest-950">{v.title}</p>
              <p className="mt-1 text-sm text-muted">{v.text}</p>
              {v.login && <p className="mt-2 font-mono text-[11px] text-forest-700">login: {v.login}</p>}
            </a>
          ))}
          <div className="rounded-2xl bg-forest-900 p-5 text-sand-50">
            <p className="text-xs font-semibold uppercase tracking-wider text-gold-500">Demo access</p>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-forest-200">Phone</dt><dd className="font-mono">0900000001</dd></div>
              <div className="flex justify-between"><dt className="text-forest-200">Normal PIN</dt><dd className="font-mono">1234</dd></div>
              <div className="flex justify-between"><dt className="text-forest-200">Secret PIN</dt><dd className="font-mono">5678</dd></div>
              <div className="flex justify-between"><dt className="text-clay-100">Danger = backwards</dt><dd className="font-mono">4321</dd></div>
              <div className="flex justify-between border-t border-white/10 pt-1.5"><dt className="text-forest-200">Staff password</dt><dd className="font-mono text-xs">Mewcha#2026</dd></div>
              <div className="flex justify-between"><dt className="text-forest-200">Case-file key</dt><dd className="font-mono text-xs">mewcha-demo-key</dd></div>
            </dl>
            <button disabled={resetting} onClick={reset} className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 py-2 text-xs font-semibold hover:bg-white/10">
              <RotateCcw size={13} className={resetting ? 'animate-spin' : ''} /> Reset demo data
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 border-t border-sand-300 pt-8 text-sm md:grid-cols-3">
          <div><p className="font-display text-lg text-forest-950">Safe by design</p><p className="mt-1 text-muted">The server decides the mode from the PIN; danger and normal look identical. Hold-for-help needs no PIN. Quick exit also locks the session on the server.</p></div>
          <div><p className="font-display text-lg text-forest-950">Private by default</p><p className="mt-1 text-muted">Answers are encrypted on her phone. The case-file key is unwrapped only in the caseworker's browser. Providers see only what she consents to share.</p></div>
          <div><p className="font-display text-lg text-forest-950">Connected services</p><p className="mt-1 text-muted">One-Stop Centres, legal aid, health, counselling, safe houses and MoLS training, with referrals tracked to completion. She tells her story once.</p></div>
        </div>
        <p className="mt-10 flex items-center gap-2 text-xs text-muted"><ShieldCheck size={14} className="text-forest-700" /> Synthetic data only · every organisation and person shown is fictional · prototype: payments, USSD and SMS are simulated</p>
      </div>
    </div>
  )
}
