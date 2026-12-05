import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  jdnToGreg, jdnToEth, ethToJdn, monthLength, weekday, holidayOn, isFastingDay, upcomingHolidays,
  MONTHS, WEEKDAYS, WEEKDAYS_LONG, todayJdn,
} from '../../lib/ethiopic'

const GMONTHS = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] }
const gLabel = (jdn) => { const g = jdnToGreg(jdn); return `${g.d} ${GMONTHS.en[g.m - 1]} ${g.y}` }

export default function CalendarView({ c, lang }) {
  const [today] = useState(todayJdn)
  const te = jdnToEth(today)
  const [view, setView] = useState({ y: te.y, m: te.m })
  const [selected, setSelected] = useState(today)

  const cells = useMemo(() => {
    const first = ethToJdn(view.y, view.m, 1)
    const lead = weekday(first)
    const len = monthLength(view.y, view.m)
    return [...Array(lead).fill(null), ...Array.from({ length: len }, (_, i) => first + i)]
  }, [view])

  const move = (dir) => setView(({ y, m }) => {
    let nm = m + dir, ny = y
    if (nm < 1) { nm = 13; ny-- } else if (nm > 13) { nm = 1; ny++ }
    return { y: ny, m: nm }
  })

  const sel = jdnToEth(selected)
  const selHoliday = holidayOn(selected, lang)
  const upcoming = upcomingHolidays(today, 3, lang)

  return (
    <div className="px-4 pb-6">
      {/* Today */}
      <section className="mt-1 border-b border-sand-200 pb-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{c.today} · {WEEKDAYS_LONG[lang][weekday(today)]}</p>
        <p className="mt-0.5 text-[28px] font-bold leading-tight tracking-tight text-ink">{MONTHS[lang][te.m - 1]} {te.d}, {te.y}</p>
        <p className="text-sm text-muted">{gLabel(today)}</p>
      </section>

      {/* Month */}
      <section className="mt-3">
        <div className="flex items-center justify-between">
          <p className="text-[15px] font-semibold">{MONTHS[lang][view.m - 1]} {view.y}</p>
          <div className="flex">
            <button onClick={() => move(-1)} aria-label={c.prev} className="grid h-10 w-10 place-items-center rounded-full text-muted hover:bg-sand-100"><ChevronLeft size={20} /></button>
            <button onClick={() => move(1)} aria-label={c.next} className="grid h-10 w-10 place-items-center rounded-full text-muted hover:bg-sand-100"><ChevronRight size={20} /></button>
          </div>
        </div>
        <div className="mt-1 grid grid-cols-7 text-center text-[10px] font-semibold uppercase text-muted">
          {WEEKDAYS[lang].map((w) => <span key={w} className="py-1">{w}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-y-0.5" data-testid="month-grid">
          {cells.map((j, i) => {
            if (!j) return <span key={`e${i}`} />
            const e = jdnToEth(j)
            const hol = holidayOn(j, lang)
            const isToday = j === today
            const isSel = j === selected
            return (
              <button key={j} onClick={() => setSelected(j)}
                className={`flex h-11 flex-col items-center justify-center rounded-lg leading-none ${isSel ? 'bg-forest-700 text-white' : isToday ? 'bg-forest-100' : 'hover:bg-sand-100'}`}>
                <span className={`text-[15px] font-semibold ${!isSel && hol ? 'text-clay-600' : ''}`}>{e.d}</span>
                <span className={`mt-0.5 text-[9px] ${isSel ? 'text-forest-100' : 'text-muted'}`}>{jdnToGreg(j).d}</span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Selected day */}
      <section className="mt-3 rounded-xl bg-sand-100 px-3.5 py-3 text-sm">
        <p className="font-semibold">{WEEKDAYS_LONG[lang][weekday(selected)]}, {MONTHS[lang][sel.m - 1]} {sel.d} · <span className="font-normal text-muted">{gLabel(selected)}</span></p>
        <p className={`mt-0.5 ${selHoliday ? 'font-medium text-clay-700' : 'text-muted'}`}>{selHoliday ?? c.noHoliday}</p>
        {isFastingDay(selected) && <p className="text-muted">{c.fasting}</p>}
      </section>

      {/* Upcoming holidays */}
      <section className="mt-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{c.upcoming}</p>
        <ul className="mt-1 divide-y divide-sand-200">
          {upcoming.map((h) => {
            const e = jdnToEth(h.jdn)
            return (
              <li key={h.jdn} className="flex items-baseline justify-between gap-3 py-2.5">
                <span className="text-[14px] font-medium">{h.name}</span>
                <span className="shrink-0 text-right text-xs text-muted">{MONTHS[lang][e.m - 1]} {e.d} · {c.inDays(h.jdn - today)}</span>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
