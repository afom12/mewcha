import { useState } from 'react'
import { X, LifeBuoy, Lock, Check, ShieldCheck, MessageCircleQuestion } from 'lucide-react'
import { api } from '../lib/api'
import { etb0, timeAgo } from '../lib/i18n'
import { Progress } from './PublicGoals'

const STEPS = ['requested', 'supported', 'sheltered', 'training', 'independent']

// The hidden area. Titled like a normal "Savings goals" page on purpose,
// so a quick glance over her shoulder reveals nothing unusual.
export default function SecretHome({ priv, t, lang, go, onExit }) {
  const [adding, setAdding] = useState(false)
  const [amount, setAmount] = useState('')
  const [err, setErr] = useState('')
  const current = STEPS.indexOf(priv.pathway)
  const am = lang === 'am'

  async function add(n) {
    const v = Number(n)
    if (!v || v <= 0) return
    try { await api('/s/pot', { method: 'POST', body: { amount: v } }); setAdding(false); setAmount(''); setErr('') }
    catch (e) { setErr(e.message) }
  }

  return (
    <div className={`flex h-full flex-col bg-sand-50 ${am ? 'am' : ''}`}>
      <header className="flex items-center justify-between bg-forest-900 px-4 py-3.5 text-sand-50">
        <div>
          <p className="font-semibold leading-tight">{t.goals}</p>
          <p className="text-[11px] text-forest-200">{t.personal}</p>
        </div>
        <button onClick={onExit} className="flex items-center gap-1 rounded-full bg-white/12 px-3 py-1.5 text-xs font-semibold hover:bg-white/20">
          <X size={14} /> {t.exit}
        </button>
      </header>

      <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between">
            <p className="font-semibold">{priv.pot.name}</p>
            <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-semibold text-gold-600">{t.personal}</span>
          </div>
          <p className="mt-1 font-display text-[26px] leading-tight text-forest-800">{etb0(priv.pot.amount)}</p>
          <Progress value={priv.pot.amount / priv.pot.target} />
          <p className="mt-1 text-[11px] text-muted">{priv.pot.amount >= priv.pot.target ? (am ? 'ግቡ ተሳክቷል ✓' : 'Goal reached ✓') : `${t.goal} ${etb0(priv.pot.target)}`}</p>
          {adding ? (
            <div className="mt-3 space-y-2">
              <div className="flex gap-2">
                {[50, 100, 200].map((n) => (
                  <button key={n} onClick={() => add(n)} className="flex-1 rounded-lg border border-sand-300 py-1.5 text-sm font-medium hover:bg-sand-100">{n}</button>
                ))}
              </div>
              <div className="flex gap-2">
                <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
                  placeholder={t.amount} className="min-w-0 flex-1 rounded-lg border border-sand-300 px-3 py-1.5 text-sm outline-none focus:border-forest-600" />
                <button onClick={() => add(amount)} className="rounded-lg bg-forest-800 px-4 text-sm font-semibold text-sand-50">{t.save}</button>
              </div>
              {err && <p className="text-xs text-danger-700">{err}</p>}
            </div>
          ) : (
            <button onClick={() => setAdding(true)} className="mt-3 w-full rounded-xl bg-sand-100 py-2 text-sm font-semibold text-forest-800 hover:bg-sand-200">+ {t.addMoney}</button>
          )}
        </div>

        <div className="grid grid-cols-[1.4fr_1fr] gap-2">
          <button onClick={() => go('help')} className="flex items-center justify-center gap-2 rounded-2xl bg-clay-600 py-3.5 font-semibold text-white shadow-sm hover:bg-clay-700">
            <LifeBuoy size={18} /> {t.needHelp}
          </button>
          <button onClick={() => go('guide')} className="flex items-center justify-center gap-1.5 rounded-2xl border-2 border-forest-800 bg-white py-3 text-[13px] font-semibold text-forest-800 hover:bg-forest-100">
            <MessageCircleQuestion size={16} /> {am ? 'ጠይቂ' : 'Ask'}
          </button>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">{t.myPath}</p>
          <ol>
            {STEPS.map((step, i) => {
              const done = i <= current
              const label = t['step' + step[0].toUpperCase() + step.slice(1)]
              return (
                <li key={step} className="flex items-center gap-3">
                  <div className="flex flex-col items-center">
                    <span className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold ${done ? 'bg-forest-700 text-white' : 'border-2 border-sand-300 text-muted'}`}>
                      {done ? <Check size={13} strokeWidth={3} /> : i + 1}
                    </span>
                    {i < STEPS.length - 1 && <span className={`h-4 w-0.5 ${i < current ? 'bg-forest-700' : 'bg-sand-300'}`} />}
                  </div>
                  <span className={`text-sm ${i < STEPS.length - 1 ? '-mt-4' : ''} ${done ? 'font-semibold text-ink' : 'text-muted'}`}>{label}</span>
                </li>
              )
            })}
          </ol>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{t.updates}</p>
          {priv.messages.length === 0 && <p className="text-sm text-muted">{t.noUpdates}</p>}
          <ul className="space-y-2.5">
            {priv.messages.slice(0, 5).map((m) => (
              <li key={m.id} className="slide-in rounded-xl bg-forest-100/60 p-3 text-[13px] leading-snug">
                {m.text}<span className="mt-1 block text-[10px] text-muted">{timeAgo(m.ts)}</span>
              </li>
            ))}
          </ul>
        </div>

        <button onClick={() => go('plan')} className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-sand-300 py-2.5 text-[12px] font-semibold text-forest-800 hover:bg-sand-100">
          <ShieldCheck size={14} /> {t.safetyPlan}
        </button>
        <p className="flex items-center justify-center gap-1.5 pb-2 text-center text-[10.5px] text-muted">
          <Lock size={11} /> {am ? 'በፍጥነት ለመውጣት ባዶ ቦታ 3 ጊዜ መታ አድርጊ' : 'Triple-tap empty space or shake to leave instantly'}
        </p>
      </div>
    </div>
  )
}
