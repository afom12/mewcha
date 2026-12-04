// Small shared UI pieces for the dashboard and presenter pages.
import { LEVELS } from '../lib/risk'
import { STATUS_LABEL } from '../lib/labels'

const RISK_STYLE = {
  critical: 'bg-danger-600 text-white',
  high: 'bg-clay-500 text-white',
  medium: 'bg-gold-100 text-gold-600 ring-1 ring-gold-500/40',
  low: 'bg-forest-100 text-forest-700',
}

export function RiskBadge({ level, size = 'sm' }) {
  return (
    <span className={`inline-flex items-center rounded-full font-semibold uppercase tracking-wide ${RISK_STYLE[level]} ${size === 'lg' ? 'px-3 py-1 text-xs' : 'px-2 py-0.5 text-[10px]'}`}>
      {LEVELS[level].label}
    </span>
  )
}

export function StatusPill({ status }) {
  const tone = {
    new: 'bg-sand-200 text-ink', contacted: 'bg-forest-100 text-forest-700', supported: 'bg-gold-100 text-gold-600',
    sheltered: 'bg-forest-700 text-white', training: 'bg-forest-800 text-white', independent: 'bg-forest-950 text-gold-100',
  }[status]
  return <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${tone}`}>{STATUS_LABEL[status]}</span>
}

export function Card({ className = '', children }) {
  return <div className={`rounded-2xl border border-sand-200 bg-white shadow-[0_1px_2px_rgba(28,35,33,0.04)] ${className}`}>{children}</div>
}
