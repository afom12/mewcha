import { ChevronLeft, Plus } from 'lucide-react'
import { etb0 } from '../lib/i18n'

// Ordinary savings goals visible to anyone. The hidden pot never appears here.
export default function PublicGoals({ bank, t, lang, go }) {
  return (
    <div className={`flex h-full flex-col bg-sand-50 ${lang === 'am' ? 'am' : ''}`}>
      <header className="flex items-center gap-2 bg-forest-900 px-3 py-4 text-sand-50">
        <button onClick={() => go('home')} className="rounded-full p-1.5 hover:bg-white/10" aria-label={t.back}><ChevronLeft size={20} /></button>
        <p className="font-semibold">{t.goals}</p>
      </header>
      <div className="space-y-3 p-4">
        {bank.goals.map((g) => (
          <div key={g.id} className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="font-semibold">{g.name}</p>
            <p className="mt-1 font-display text-xl text-forest-800">{etb0(g.amount)}</p>
            <Progress value={g.amount / g.target} />
            <p className="mt-1 text-[11px] text-muted">{t.goal} {etb0(g.target)}</p>
          </div>
        ))}
        <button className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-sand-300 py-4 text-sm font-medium text-muted">
          <Plus size={16} /> {t.newGoal}
        </button>
      </div>
    </div>
  )
}

export function Progress({ value, tone = 'forest' }) {
  const color = tone === 'clay' ? 'bg-clay-600' : 'bg-forest-600'
  return (
    <div className="mt-2 h-2 overflow-hidden rounded-full bg-sand-200">
      <div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${Math.min(100, value * 100)}%` }} />
    </div>
  )
}
