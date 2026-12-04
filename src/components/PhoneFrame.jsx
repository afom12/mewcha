import { useEffect, useState } from 'react'
import { Signal, Wifi, BatteryMedium } from 'lucide-react'
import { clock } from '../lib/i18n'

// Draws a phone around the app on laptops. On a real phone it goes full screen.
export default function PhoneFrame({ children, dark = false, force = false }) {
  const [now, setNow] = useState(() => Date.now())
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 520 && !force)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 20_000)
    const r = () => setIsMobile(window.innerWidth < 520 && !force)
    window.addEventListener('resize', r)
    return () => { clearInterval(t); window.removeEventListener('resize', r) }
  }, [force])

  if (isMobile) return <div className="relative h-dvh w-full overflow-hidden bg-sand-50">{children}</div>

  return (
    <div className="relative h-[760px] w-[372px] shrink-0 rounded-[52px] bg-forest-950 p-[11px] shadow-[0_30px_60px_-20px_rgba(10,35,29,0.55)] ring-1 ring-black/40">
      <div className="relative flex h-full flex-col overflow-hidden rounded-[42px] bg-sand-50">
        <div className={`flex h-9 shrink-0 items-center justify-between px-7 text-[12px] font-semibold ${dark ? 'bg-forest-900 text-sand-50' : 'bg-forest-900 text-sand-50'}`}>
          <span>{clock(now)}</span>
          <span className="absolute left-1/2 top-2 h-6 w-24 -translate-x-1/2 rounded-full bg-forest-950" />
          <span className="flex items-center gap-1"><Signal size={13} /><Wifi size={13} /><BatteryMedium size={15} /></span>
        </div>
        <div className="relative min-h-0 flex-1">{children}</div>
      </div>
    </div>
  )
}
