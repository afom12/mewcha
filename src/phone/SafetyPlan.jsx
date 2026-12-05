import { X, ShieldCheck, KeyRound, Hand, LogOut, PhoneOff, Info, Siren, Phone } from 'lucide-react'
import { api } from '../lib/api'

const ICONS = [KeyRound, Hand, LogOut, PhoneOff, Info, Phone, Siren]

// Shown the first time she opens the hidden area (and any time from "Safety plan").
// Designed for panic: one thing to remember, everything else is a gesture.
export default function SafetyPlan({ t, lang, go, onExit, seen, onDone }) {
  async function done() {
    if (!seen) await api('/s/safety-plan-seen', { method: 'POST' })
    await onDone?.()
    go('home')
  }
  return (
    <div className={`flex h-full flex-col bg-sand-100 ${lang === 'am' ? 'am' : ''}`}>
      <header className="flex items-center justify-between border-b border-sand-200 bg-white px-4 py-3 text-ink">
        <div>
          <p className="font-semibold leading-tight">{t.goals}</p>
          <p className="text-[11px] text-muted">{t.personal}</p>
        </div>
        <button onClick={onExit} className="flex items-center gap-1 rounded-full border border-sand-300 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-sand-100">
          <X size={14} /> {t.exit}
        </button>
      </header>
      <div className="no-scrollbar flex-1 space-y-2.5 overflow-y-auto p-4">
        <div className="flex items-center gap-2.5 px-1 pb-1">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-forest-800 text-gold-500"><ShieldCheck size={20} /></span>
          <div>
            <p className="font-display text-xl leading-tight text-forest-950">{t.safetyPlan}</p>
            <p className="text-[12px] leading-snug text-muted">{t.planIntro}</p>
          </div>
        </div>
        {t.plan.map(([title, body], i) => {
          const Icon = ICONS[i]
          const urgent = i === t.plan.length - 1
          return (
            <div key={i} className={`flex gap-3 rounded-xl p-3.5 ${urgent ? 'bg-danger-50 ring-1 ring-danger-100' : 'bg-white'}`}>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${urgent ? 'bg-danger-600 text-white' : 'bg-forest-100 text-forest-800'}`}><Icon size={16} /></span>
              <div>
                <p className="text-[13px] font-semibold leading-snug">{title}</p>
                <p className="mt-0.5 text-[12.5px] leading-snug text-muted">{body}</p>
              </div>
            </div>
          )
        })}
      </div>
      <div className="border-t border-sand-200 bg-white p-4">
        <button onClick={done} className="w-full rounded-xl bg-forest-800 py-3 font-semibold text-white hover:bg-forest-900">{t.understood}</button>
      </div>
    </div>
  )
}
