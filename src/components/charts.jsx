/** Thin, labelled charts — muted gridlines, direct labels, no rainbow. */

export function HBarChart({ title, subtitle, data = {}, labels = {}, accent = 'spruce' }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1])
  const max = Math.max(1, ...entries.map(([, v]) => v))
  const bar = {
    spruce: 'bg-spruce',
    marigold: 'bg-marigold',
    medium: 'bg-risk-medium',
    high: 'bg-risk-high',
  }[accent] ?? 'bg-spruce'

  return (
    <div className="flex h-full flex-col rounded-[10px] border border-line bg-surface p-5">
      {(title || subtitle) && (
        <div className="mb-5">
          {title && <p className="font-display text-base text-ink">{title}</p>}
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
      )}
      {entries.length === 0 ? (
        <p className="text-sm text-muted">No data yet.</p>
      ) : (
        <ul className="flex flex-1 flex-col justify-center gap-3.5">
          {entries.map(([k, v]) => (
            <li key={k}>
              <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate text-muted">{labels[k] ?? k}</span>
                <span className="font-tabular font-semibold text-ink">{v}</span>
              </div>
              <div className="h-[6px] overflow-hidden rounded-full bg-canvas">
                <div className={`h-full rounded-full ${bar}`} style={{ width: `${(v / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Simple donut with centre label. Uses CSS conic-gradient for the ring only. */
export function DonutChart({ title, subtitle, data = {}, labels = {}, colors }) {
  const entries = Object.entries(data).filter(([, v]) => v > 0)
  const total = entries.reduce((s, [, v]) => s + v, 0) || 1
  const palette = colors ?? ['#1F5C4D', '#E0A526', '#2F6690', '#C2701A', '#5B8A6A', '#B3261E']

  let cursor = 0
  const stops = entries.map(([k, v], i) => {
    const start = cursor
    const pct = (v / total) * 100
    cursor += pct
    return { key: k, color: palette[i % palette.length], start, end: cursor, value: v }
  })
  const gradient = stops.length
    ? `conic-gradient(${stops.map((s) => `${s.color} ${s.start}% ${s.end}%`).join(', ')})`
    : 'conic-gradient(#E2E6E3 0 100%)'

  return (
    <div className="flex h-full flex-col rounded-[10px] border border-line bg-surface p-5">
      {(title || subtitle) && (
        <div className="mb-4">
          {title && <p className="font-display text-base text-ink">{title}</p>}
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
      )}
      <div className="flex flex-1 flex-col items-center justify-center gap-5 sm:flex-row sm:items-center sm:justify-start sm:gap-8">
        <div className="relative h-36 w-36 shrink-0">
          <div className="h-full w-full rounded-full" style={{ background: gradient }} />
          <div className="absolute inset-[18%] grid place-items-center rounded-full bg-surface">
            <div className="text-center">
              <p className="font-tabular text-2xl font-semibold text-ink">{total}</p>
              <p className="text-[10px] text-muted">total</p>
            </div>
          </div>
        </div>
        <ul className="w-full space-y-2 text-sm sm:w-auto sm:min-w-[140px]">
          {stops.map((s) => (
            <li key={s.key} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
              <span className="min-w-0 flex-1 truncate text-muted">{labels[s.key] ?? s.key}</span>
              <span className="font-tabular font-medium text-ink">{s.value}</span>
            </li>
          ))}
          {stops.length === 0 && <li className="text-muted">No data yet.</li>}
        </ul>
      </div>
    </div>
  )
}

/** Vertical column chart for a small time/status series. */
export function ColumnChart({ title, subtitle, data = {}, labels = {} }) {
  const entries = Object.entries(data)
  const max = Math.max(1, ...entries.map(([, v]) => v))
  return (
    <div className="flex h-full flex-col rounded-[10px] border border-line bg-surface p-5">
      {(title || subtitle) && (
        <div className="mb-5">
          {title && <p className="font-display text-base text-ink">{title}</p>}
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
      )}
      {entries.length === 0 ? (
        <p className="text-sm text-muted">No data yet.</p>
      ) : (
        <div className="flex flex-1 items-end gap-2 pt-2" style={{ minHeight: 140 }}>
          {entries.map(([k, v]) => (
            <div key={k} className="flex min-w-0 flex-1 flex-col items-center gap-2">
              <span className="font-tabular text-xs font-medium text-ink">{v}</span>
              <div className="flex w-full flex-1 items-end justify-center">
                <div
                  className="w-full max-w-[36px] rounded-t-[4px] bg-spruce"
                  style={{ height: `${Math.max(8, (v / max) * 100)}%` }}
                  title={`${labels[k] ?? k}: ${v}`}
                />
              </div>
              <span className="w-full truncate text-center text-[10px] text-muted">{labels[k] ?? k}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function MetricTile({ label, value, hint, tone }) {
  return (
    <div className="rounded-[10px] border border-line bg-surface px-5 py-4">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-2 font-tabular text-3xl font-semibold tracking-tight ${tone === 'warn' ? 'text-risk-critical' : 'text-ink'}`}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  )
}
