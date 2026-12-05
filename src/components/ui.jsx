// Small shared UI pieces for the dashboard and presenter pages.
import { Loader2, AlertTriangle } from 'lucide-react'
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
  return <div className={`rounded-xl border border-sand-200 bg-white ${className}`}>{children}</div>
}

// One quiet strip of key numbers instead of a row of identical cards.
// items: [{ label, value, tone? }] - tone 'warn' turns a non-zero value red.
export function StatStrip({ items, cols = 4 }) {
  const grid = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-4', 5: 'sm:grid-cols-5' }[cols]
  return (
    <dl className={`grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-sand-200 bg-sand-200 ${grid}`}>
      {items.map(({ label, value, tone }) => (
        <div key={label} className="bg-white px-4 py-3">
          <dt className="text-xs text-muted">{label}</dt>
          <dd className={`mt-1 text-xl font-bold leading-tight tracking-tight sm:text-[22px] ${tone === 'warn' && value ? 'text-danger-600' : 'text-ink'}`}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

// Shown while a live request has no data yet: a spinner only while really loading, otherwise the real error.
// 401 means the staff session ended (it is lost when the API restarts), so say that plainly.
export function LoadState({ live }) {
  if (!live.error) return <Loader2 className="mx-auto animate-spin text-forest-700" aria-label="Loading" />
  const expired = live.error.status === 401
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-xl border border-sand-200 bg-white p-6 text-center text-sm">
      <AlertTriangle className="text-danger-600" size={22} />
      <p className="font-semibold text-ink">{expired ? 'Your session has expired' : 'This page could not be loaded'}</p>
      <p className="text-muted">{expired ? 'Please sign in again to continue.' : `${live.error.message}${live.error.status ? ` (error ${live.error.status})` : ''}`}</p>
      <button onClick={expired ? () => window.location.reload() : live.reload} className="h-9 rounded-lg border border-sand-300 px-4 font-semibold hover:bg-sand-100">{expired ? 'Sign in again' : 'Try again'}</button>
    </div>
  )
}

// A refresh failed but earlier data is still on screen: say so instead of silently showing stale numbers.
export function StaleNotice({ live }) {
  if (!live.error || !live.data) return null
  return <p role="alert" className="rounded-lg bg-danger-100 px-3 py-2 text-sm text-danger-700">{live.error.status === 401 ? 'Your session has expired. Sign in again to see current data.' : `Could not refresh: ${live.error.message}`}</p>
}
