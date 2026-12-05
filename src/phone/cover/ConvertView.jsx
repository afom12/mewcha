import { useState } from 'react'
import { ArrowDown } from 'lucide-react'
import { gregToJdn, jdnToEth, ethToJdn, jdnToGreg, monthLength, MONTHS, todayJdn } from '../../lib/ethiopic'

const GMONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const field = 'h-11 w-full rounded-lg border border-sand-300 bg-white px-2.5 text-[15px] outline-none focus:border-forest-700'

export default function ConvertView({ c, lang }) {
  const [t] = useState(() => jdnToEth(todayJdn()))
  const [g, setG] = useState(() => { const d = jdnToGreg(todayJdn()); return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}` })
  const [e, setE] = useState(() => ({ ...t }))

  const [gy, gm, gd] = g.split('-').map(Number)
  const ge = gy ? jdnToEth(gregToJdn(gy, gm, gd)) : null
  const day = Math.min(e.d, monthLength(e.y, e.m))
  const eg = jdnToGreg(ethToJdn(e.y, e.m, day))

  return (
    <div className="space-y-5 px-4 pb-6 pt-1">
      <section>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{c.gToE}</p>
        <input type="date" value={g} onChange={(ev) => setG(ev.target.value)} className={`${field} mt-2`} aria-label={c.gToE} />
        <ArrowDown size={16} className="mx-auto my-1.5 text-muted" />
        <p className="rounded-lg bg-sand-100 px-3 py-3 text-lg font-semibold" data-testid="g-to-e">
          {ge ? `${MONTHS[lang][ge.m - 1]} ${ge.d}, ${ge.y}` : '—'}
        </p>
      </section>

      <section>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{c.eToG}</p>
        <div className="mt-2 grid grid-cols-[1fr_1.6fr_1.2fr] gap-2">
          <select aria-label={c.day} value={day} onChange={(ev) => setE({ ...e, d: +ev.target.value })} className={field}>
            {Array.from({ length: monthLength(e.y, e.m) }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
          <select aria-label={c.month} value={e.m} onChange={(ev) => setE({ ...e, m: +ev.target.value })} className={field}>
            {MONTHS[lang].map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <input aria-label={c.year} type="number" inputMode="numeric" value={e.y} onChange={(ev) => setE({ ...e, y: +ev.target.value || t.y })} className={field} />
        </div>
        <ArrowDown size={16} className="mx-auto my-1.5 text-muted" />
        <p className="rounded-lg bg-sand-100 px-3 py-3 text-lg font-semibold">{eg.d} {GMONTHS[eg.m - 1]} {eg.y}</p>
      </section>
    </div>
  )
}
