import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  MonitorPlay, Smartphone, LayoutDashboard, HeartHandshake, Phone, Building2, RotateCcw,
  ShieldCheck, Stethoscope, BarChart3, Server, Users,
} from 'lucide-react'
import { api } from '../lib/api'
import { clearSessionKey } from '../lib/crypto'

const ICON = 18
const STROKE = 1.5

const ENTRIES = [
  { to: '/phone', icon: Smartphone, who: 'For her', title: 'Phone app', text: 'Qen calendar on the surface. Private notes hold the way out.' },
  { to: '/ussd', icon: Phone, who: 'For her', title: 'Basic phone', text: '*889# calendar service with PIN-locked reminders.' },
  { to: '/dashboard', icon: LayoutDashboard, who: 'Helpers', title: 'Caseworker', text: 'Alerts, encrypted cases, grants and referrals.', login: 'hana' },
  { to: '/provider', icon: Stethoscope, who: 'Helpers', title: 'Providers', text: 'Only what she agreed to share.', login: 'osc' },
  { to: '/branch', icon: Building2, who: 'Helpers', title: 'Service point', text: 'Code phrase and voucher redemption.', login: 'teller' },
  { to: '/admin', icon: BarChart3, who: 'Programme', title: 'Admin', text: 'Impact, partners and audit.', login: 'admin' },
  { to: '/fund', icon: HeartHandshake, who: 'Programme', title: 'Community fund', text: 'How emergency and recovery grants are funded.' },
  { to: '/volunteer', icon: Users, who: 'Community', title: 'Temporary host volunteers', text: 'Offer a short, safe stay while a caseworker arranges a qualified provider.' },
]

const DEMO = [
  ['Phone', '0900000001'],
  ['Notes PIN', '1234'],
  ['Secret PIN', '5678'],
  ['Danger PIN', '4321'],
  ['Staff password', 'Mewcha#2026'],
  ['Case-file key', 'mewcha-demo-key'],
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
    <div className="min-h-full bg-canvas">
      <section className="border-b border-line bg-spruce">
        <div className="mx-auto grid max-w-[1280px] gap-12 px-6 py-14 sm:px-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end lg:gap-16 lg:py-16">
          <div className="text-left text-white">
            <p className="text-[13px] leading-none text-white/60">Biruh-Enat Hackathon 2026 · Track 01</p>
            <h1 className="mt-5 font-display text-[3.25rem] font-semibold leading-[0.96] tracking-[-0.03em] sm:text-[4.25rem]">
              Mewcha
              <span className="am mt-2 block text-[2.25rem] font-semibold tracking-normal text-marigold sm:text-[2.75rem]">መውጫ</span>
            </h1>
            <p className="mt-6 max-w-lg text-[15px] leading-[1.65] text-white/75 sm:text-base">
              A way out, hidden inside ordinary life. On her phone it is a calendar. Behind one code it is care, consent and support.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/stage"
                className="inline-flex h-11 items-center gap-2 rounded-[6px] bg-marigold px-5 text-[14px] font-medium text-ink transition duration-150 ease-out hover:brightness-105"
              >
                <MonitorPlay size={ICON} strokeWidth={STROKE} className="opacity-90" />
                Start presenter view
              </Link>
              <a
                href="/phone"
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center rounded-[6px] border border-white/25 px-5 text-[14px] font-medium text-white transition duration-150 ease-out hover:border-white/45 hover:bg-white/[0.06]"
              >
                Open phone app
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-white/55">
              <span className="inline-flex items-center gap-1.5">
                <Server size={14} strokeWidth={STROKE} className={health?.ok ? 'text-white/70' : 'text-[#ffb4ae]'} />
                {health?.ok ? 'API online' : health ? 'API offline' : 'Checking…'}
              </span>
              {health?.ok && (
                <>
                  <span className="h-3 w-px bg-white/20" aria-hidden />
                  <span>{health.ai === 'gemini' ? 'Gemini ready' : 'Offline AI engine'}</span>
                </>
              )}
            </div>
          </div>

          <aside className="relative hidden lg:block" aria-hidden>
            <div className="rounded-[10px] border border-white/12 bg-[#14362E]">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
                <p className="text-[12px] text-white/50">Caseworker · live</p>
                <span className="h-1.5 w-1.5 rounded-full bg-marigold" />
              </div>
              <div className="px-5 py-4">
                <div className="border-l-2 border-[#ffb4ae] pl-3">
                  <p className="text-[13px] font-medium text-[#ffb4ae]">Danger code used</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-white/55">Do not call. Follow the safety plan.</p>
                </div>
                <ul className="mt-4 divide-y divide-white/8">
                  {[
                    ['Meron K.', 'High', '5 h'],
                    ['Tigist B.', 'High', '1 d'],
                    ['Bethlehem G.', 'Low', '2 d'],
                  ].map(([name, risk, wait]) => (
                    <li key={name} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <span className={`h-8 w-0.5 shrink-0 ${risk === 'High' ? 'bg-marigold' : 'bg-risk-low'}`} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium text-white">{name}</p>
                        <p className="text-[11px] text-white/40">Waiting {wait}</p>
                      </div>
                      <span className="text-[11px] text-white/50">{risk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] px-6 py-12 sm:px-8 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-ink">Open a view</h2>
            <p className="mt-2 max-w-xl text-[14px] leading-[1.6] text-muted">
              Every screen works on phone, tablet and desktop. Synthetic data only.
            </p>
          </div>
          <p className="inline-flex items-center gap-1.5 text-[12px] text-muted">
            <ShieldCheck size={14} strokeWidth={STROKE} />
            Payments, USSD and SMS are simulated
          </p>
        </div>

        {/* Directory — hairline grid, not eight boxed cards */}
        <div className="mt-8 grid grid-cols-1 border-t border-line sm:grid-cols-2 xl:grid-cols-4">
          {ENTRIES.map((v, i) => (
            <a
              key={v.to}
              href={v.to}
              target="_blank"
              rel="noreferrer"
              className={`group flex min-h-[152px] flex-col border-b border-line py-6 pr-6 transition duration-150 ease-out hover:bg-surface sm:py-7 ${
                i % 2 === 0 ? 'sm:pr-8' : 'sm:pl-8 sm:pr-0'
              } ${
                i % 4 !== 3 ? 'xl:border-r xl:pr-8' : 'xl:pr-0'
              } ${
                i % 4 !== 0 ? 'xl:pl-8' : 'xl:pl-0'
              }`}
            >
              <div className="flex items-center gap-2 text-muted">
                <v.icon size={ICON} strokeWidth={STROKE} className="shrink-0 transition duration-150 group-hover:text-spruce" />
                <span className="text-[12px] leading-none">{v.who}</span>
              </div>
              <p className="mt-4 text-[16px] font-semibold tracking-[-0.015em] text-ink transition duration-150 group-hover:text-spruce">
                {v.title}
              </p>
              <p className="mt-1.5 flex-1 text-[13px] leading-[1.55] text-muted">{v.text}</p>
              {v.login && (
                <p className="mt-4 font-mono text-[11px] text-muted/80">login {v.login}</p>
              )}
            </a>
          ))}
        </div>

        <section className="mt-14">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
            <p className="text-[13px] font-medium text-ink">Demo access</p>
            <button
              type="button"
              disabled={resetting}
              onClick={reset}
              className="inline-flex h-9 items-center gap-2 rounded-[6px] px-3 text-[13px] font-medium text-muted transition duration-150 ease-out hover:bg-surface hover:text-ink disabled:opacity-50"
            >
              <RotateCcw size={14} strokeWidth={STROKE} className={resetting ? 'animate-spin' : ''} />
              {resetting ? 'Resetting…' : 'Reset demo data'}
            </button>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 pt-5 sm:grid-cols-3 lg:grid-cols-6">
            {DEMO.map(([label, value]) => (
              <div key={label}>
                <dt className="text-[11px] text-muted">{label}</dt>
                <dd className={`mt-1 font-mono text-[13px] ${label === 'Danger PIN' ? 'text-risk-critical' : 'text-ink'}`}>
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="mt-14 grid grid-cols-1 gap-8 border-t border-line pt-10 md:grid-cols-3 md:gap-10">
          <div>
            <p className="text-[14px] font-medium text-ink">Safe by design</p>
            <p className="mt-2 text-[13px] leading-[1.6] text-muted">The server decides the mode from her PIN. Danger and normal look identical. Hold-for-help needs no PIN.</p>
          </div>
          <div>
            <p className="text-[14px] font-medium text-ink">Private by default</p>
            <p className="mt-2 text-[13px] leading-[1.6] text-muted">Answers are encrypted on her phone. Providers see only what she consents to share.</p>
          </div>
          <div>
            <p className="text-[14px] font-medium text-ink">Connected services</p>
            <p className="mt-2 text-[13px] leading-[1.6] text-muted">One-Stop Centres, legal aid, health, counselling, safe houses and skills training — tracked to completion.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
