import { useState } from 'react'
import { ArrowUpRight, Receipt, Smartphone, PiggyBank, LogOut, Home, CreditCard, User, Bell, Eye, EyeOff } from 'lucide-react'
import BankMark from './BankMark'
import { etb, timeAgo } from '../lib/i18n'

// The ordinary banking home. Shown after the normal PIN AND after the danger PIN.
// It must never reveal anything about the hidden area.
export default function NormalHome({ bank: u, t, lang, go, lock }) {
  // Balance is hidden by default, like many banking apps, so a glance at the screen reveals nothing.
  const [showBal, setShowBal] = useState(false)
  return (
    <div className={`flex h-full flex-col bg-sand-50 ${lang === 'am' ? 'am' : ''}`}>
      <header className="bg-forest-900 px-5 pb-16 pt-4 text-sand-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BankMark size={30} />
            <div>
              <p className="text-[11px] text-forest-200">{t.goodMorning},</p>
              <p className="font-semibold leading-tight">{u.name.split(' ')[0]}</p>
            </div>
          </div>
          <div className="flex gap-1">
            <button className="rounded-full p-2 hover:bg-white/10" aria-label="Notifications"><Bell size={18} /></button>
            <button onClick={lock} className="rounded-full p-2 hover:bg-white/10" aria-label={t.logout}><LogOut size={18} /></button>
          </div>
        </div>
      </header>

      <div className="-mt-12 px-4">
        <div className="relative overflow-hidden rounded-2xl bg-forest-800 p-5 text-sand-50 shadow-lg">
          <div className="absolute -right-8 -top-10 h-32 w-32 rounded-full border-[18px] border-gold-500/25" />
          <div className="flex items-center justify-between">
            <p className="text-xs text-forest-200">{t.available}</p>
            <button onClick={() => setShowBal((v) => !v)} className="relative z-10 flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] hover:bg-white/20" aria-label={showBal ? t.hideBal : t.showBal}>
              {showBal ? <EyeOff size={13} /> : <Eye size={13} />} {showBal ? t.hideBal : t.showBal}
            </button>
          </div>
          <p className="mt-1 font-display text-[28px] leading-none">{showBal ? etb(u.balance) : '•••••• ETB'}</p>
          <p className="mt-3 text-xs tracking-widest text-forest-200">SAVINGS •••• {u.accountNo.slice(-4)}</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 px-4 pt-5">
        <Tile icon={ArrowUpRight} label={t.send} />
        <Tile icon={Receipt} label={t.bills} />
        <Tile icon={Smartphone} label={t.airtime} />
        <Tile icon={PiggyBank} label={t.goals} onClick={() => go('goals')} />
      </div>

      <div className="no-scrollbar mt-5 flex-1 overflow-y-auto px-4 pb-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{t.recent}</p>
        <ul className="divide-y divide-sand-200 rounded-2xl bg-white px-4 shadow-sm">
          {u.transactions.slice(0, 5).map((tx) => (
            <li key={tx.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <p className="font-medium">{tx.label}</p>
                <p className="text-[11px] text-muted">{timeAgo(tx.ts, lang)}</p>
              </div>
              <span className={tx.amount > 0 ? 'font-semibold text-forest-700' : 'font-medium text-ink'}>
                {tx.amount > 0 ? '+' : '−'}{Math.abs(tx.amount).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <nav className="flex justify-around border-t border-sand-200 bg-white py-2.5 text-[10px] text-muted">
        <span className="flex flex-col items-center text-forest-800"><Home size={19} />{t.home}</span>
        <span className="flex flex-col items-center"><CreditCard size={19} />{t.cards}</span>
        <span className="flex flex-col items-center"><User size={19} />{t.profile}</span>
      </nav>
    </div>
  )
}

function Tile({ icon: Icon, label, onClick }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1.5 rounded-xl py-2 text-center hover:bg-sand-100">
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-forest-100 text-forest-800"><Icon size={19} /></span>
      <span className="text-[10.5px] font-medium leading-tight text-ink">{label}</span>
    </button>
  )
}
