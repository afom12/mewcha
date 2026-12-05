// Shared UI primitives for staff portals.
import { Loader2, AlertTriangle, X } from 'lucide-react'
import { useEffect } from 'react'
import { LEVELS } from '../lib/risk'
import { STATUS_LABEL } from '../lib/labels'

const RISK = {
  critical: { fg: 'text-risk-critical', bg: 'bg-risk-critical-soft', bar: 'bg-risk-critical' },
  high: { fg: 'text-risk-high', bg: 'bg-risk-high-soft', bar: 'bg-risk-high' },
  medium: { fg: 'text-risk-medium', bg: 'bg-risk-medium-soft', bar: 'bg-risk-medium' },
  low: { fg: 'text-risk-low', bg: 'bg-risk-low-soft', bar: 'bg-risk-low' },
}

export function RiskBadge({ level, size = 'sm' }) {
  const tone = RISK[level] ?? RISK.low
  return (
    <span className={`inline-flex items-center rounded-full font-medium ${tone.bg} ${tone.fg} ${size === 'lg' ? 'px-3 py-1 text-xs' : 'px-2 py-0.5 text-[11px]'}`}>
      {LEVELS[level]?.label ?? level}
    </span>
  )
}

export function RiskBar({ level }) {
  return <span className={`absolute inset-y-0 left-0 w-1 ${RISK[level]?.bar ?? 'bg-line'}`} aria-hidden />
}

export function StatusPill({ status }) {
  const tone = {
    new: 'bg-canvas text-ink',
    contacted: 'bg-spruce-soft text-spruce',
    supported: 'bg-marigold-soft text-ink',
    sheltered: 'bg-spruce text-white',
    training: 'bg-spruce text-white',
    independent: 'bg-ink text-white',
  }[status] ?? 'bg-canvas text-muted'
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${tone}`}>{STATUS_LABEL[status] ?? status}</span>
}

export function Chip({ active, onClick, children, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition ${
        active
          ? 'border-spruce bg-spruce-soft text-spruce'
          : 'border-line bg-surface text-muted hover:bg-canvas'
      }`}
    >
      {children}
      {count != null && <span className="font-tabular text-[11px] opacity-70">{count}</span>}
    </button>
  )
}

export function Panel({ className = '', children }) {
  return <div className={`rounded-[10px] border border-line bg-surface ${className}`}>{children}</div>
}

export const Card = Panel

export function StatStrip({ items, cols = 4 }) {
  const grid = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-4', 5: 'sm:grid-cols-5' }[cols]
  return (
    <dl className={`grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-line bg-line ${grid}`}>
      {items.map(({ label, value, tone }) => (
        <div key={label} className="bg-surface px-4 py-3">
          <dt className="text-xs text-muted">{label}</dt>
          <dd className={`mt-1 font-tabular text-xl font-semibold leading-tight tracking-tight sm:text-[22px] ${tone === 'warn' && value ? 'text-risk-critical' : 'text-ink'}`}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Button({ variant = 'primary', size = 'md', className = '', children, ...props }) {
  const sizes = { sm: 'h-8 px-3 text-xs', md: 'h-10 px-4 text-sm', lg: 'h-11 px-5 text-sm' }
  const variants = {
    primary: 'bg-spruce text-white hover:bg-forest-900 disabled:bg-line disabled:text-muted',
    secondary: 'border border-line bg-surface text-ink hover:bg-canvas disabled:opacity-50',
    danger: 'bg-risk-critical text-white hover:bg-danger-700 disabled:opacity-50',
    ghost: 'text-muted hover:bg-canvas hover:text-ink disabled:opacity-40',
  }
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-[6px] font-medium transition disabled:cursor-not-allowed ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function Input({ className = '', ...props }) {
  return (
    <input
      className={`h-10 w-full rounded-[6px] border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-muted focus:border-spruce ${className}`}
      {...props}
    />
  )
}

export function EmptyState({ children }) {
  return <p className="px-5 py-10 text-center text-sm text-muted">{children}</p>
}

export function SkeletonRows({ rows = 3 }) {
  return (
    <div className="space-y-3 p-4" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="skeleton h-8 w-8 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="skeleton h-3 w-2/3" />
            <div className="skeleton h-2.5 w-1/2" />
          </div>
          <div className="skeleton h-8 w-16" />
        </div>
      ))}
    </div>
  )
}

/** Right slide-over panel. Animates only when opened by user action. */
export function SlideOver({ open, onClose, title, subtitle, children, width = 'max-w-xl' }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="slide-over-title">
      <button type="button" className="anim-backdrop absolute inset-0 bg-ink/25" aria-label="Close panel" onClick={onClose} />
      <aside className={`anim-slide-over relative flex h-full w-full ${width} flex-col border-l border-line bg-surface shadow-[var(--shadow-float)]`}>
        <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
            <h2 id="slide-over-title" className="font-display text-xl text-ink">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-[6px] text-muted hover:bg-canvas hover:text-ink"
            aria-label="Close"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </aside>
    </div>
  )
}

// Shown while a live request has no data yet. 401 means the staff session ended.
export function LoadState({ live }) {
  if (!live.error) return <Loader2 className="mx-auto animate-spin text-spruce" aria-label="Loading" />
  const expired = live.error.status === 401
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-[10px] border border-line bg-surface p-6 text-center text-sm">
      <AlertTriangle className="text-risk-critical" size={22} strokeWidth={1.5} />
      <p className="font-semibold text-ink">{expired ? 'Your session has expired' : 'This page could not be loaded'}</p>
      <p className="text-muted">{expired ? 'Please sign in again to continue.' : `${live.error.message}${live.error.status ? ` (error ${live.error.status})` : ''}`}</p>
      <button
        type="button"
        onClick={expired ? () => window.location.reload() : live.reload}
        className="h-9 rounded-[6px] border border-line px-4 font-medium hover:bg-canvas"
      >
        {expired ? 'Sign in again' : 'Try again'}
      </button>
    </div>
  )
}

// A refresh failed but earlier data is still on screen.
export function StaleNotice({ live }) {
  if (!live.error || !live.data) return null
  return (
    <p role="alert" className="rounded-[6px] bg-risk-critical-soft px-3 py-2 text-sm text-risk-critical">
      {live.error.status === 401
        ? 'Your session has expired. Sign in again to see current data.'
        : `Could not refresh: ${live.error.message}`}
    </p>
  )
}
