import { useState } from 'react'
import { HeartHandshake, Coffee, Car, ShoppingBasket, Pill } from 'lucide-react'
import PhoneFrame from '../components/PhoneFrame'
import { useFitScale } from '../lib/useFitScale'
import BankMark from '../phone/BankMark'
import { api, useLive } from '../lib/api'
import { etb0 } from '../lib/i18n'

const PURCHASES = [
  { merchant: 'Coffee, Bole', price: 47, icon: Coffee },
  { merchant: 'Ride, Mexico Sq.', price: 123, icon: Car },
  { merchant: 'Supermarket', price: 368, icon: ShoppingBasket },
  { merchant: 'Pharmacy', price: 112, icon: Pill },
]

function FundApp() {
  const { data: fund } = useLive('/public/fund', ['fund'])
  const [toast, setToast] = useState(null)
  if (!fund) return <div className="h-full bg-sand-50" />

  async function buy(p) {
    const { donation } = await api('/public/fund/purchase', { method: 'POST', body: { merchant: p.merchant, price: p.price } })
    setToast(donation > 0 ? `${p.price} → ${p.price + donation} ETB · ${donation} ETB to the Mewcha Fund` : `Paid ${p.price} ETB`)
    setTimeout(() => setToast(null), 2400)
  }

  return (
    <div className="flex h-full flex-col bg-sand-50">
      <header className="flex items-center gap-2.5 bg-forest-900 px-5 py-4 text-sand-50">
        <BankMark size={28} />
        <div><p className="font-semibold leading-tight">Give back</p><p className="text-[11px] text-forest-200">{fund.customer.name} · simulated</p></div>
      </header>

      <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
        <div className="rounded-xl border border-sand-200 bg-white p-4">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-clay-100 text-clay-600"><HeartHandshake size={20} /></span>
            <div className="flex-1">
              <p className="font-semibold">Round up for Mewcha</p>
              <p className="text-xs leading-snug text-muted">Round each purchase up to the next 5 ETB. The change helps women escaping violence.</p>
            </div>
            <button onClick={() => api('/public/fund/round-up', { method: 'POST', body: { on: !fund.customer.roundUp } })} role="switch" aria-checked={fund.customer.roundUp}
              className={`relative h-7 w-12 shrink-0 rounded-full transition ${fund.customer.roundUp ? 'bg-forest-700' : 'bg-sand-300'}`}>
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${fund.customer.roundUp ? 'left-6' : 'left-1'}`} />
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-forest-800 p-5 text-center text-sand-50">
          <p className="text-xs text-forest-200">Mewcha Fund, together</p>
          <p className="mt-1 font-display text-3xl">{etb0(fund.total)}</p>
          <p className="mt-1 text-xs text-gold-100">{fund.helped} women helped this year · {fund.donors.toLocaleString()} customers</p>
        </div>

        <div className="rounded-xl border border-sand-200 bg-white p-4">
          <p className="text-xs text-muted">You gave this month</p>
          <p className="font-display text-2xl text-forest-800">{etb0(fund.customer.month)}</p>
        </div>

        <div>
          <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-muted">Try a purchase</p>
          <div className="grid grid-cols-2 gap-2">
            {PURCHASES.map((p) => (
              <button key={p.merchant} onClick={() => buy(p)} className="flex items-center gap-2 rounded-xl border border-sand-200 bg-white p-3 text-left hover:bg-sand-100">
                <p.icon size={18} className="text-forest-700" />
                <span><span className="block text-[12px] font-medium leading-tight">{p.merchant}</span><span className="text-[11px] text-muted">{p.price} ETB</span></span>
              </button>
            ))}
          </div>
        </div>
        <p className="px-1 text-center text-[10.5px] text-muted">No names are ever shown. Only totals.</p>
      </div>

      {toast && <div className="slide-in absolute inset-x-4 bottom-4 rounded-xl bg-forest-950 px-4 py-3 text-center text-sm font-medium text-gold-100 shadow-lg">{toast}</div>}
    </div>
  )
}

export default function FundPage() {
  const force = new URLSearchParams(window.location.search).has('frame')
  const scale = useFitScale(force)
  return (
    <div className="paper flex h-full min-h-full items-center justify-center gap-12 overflow-hidden p-4">
      {!force && (
        <div className="hidden max-w-sm lg:block">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Part 3 · Community fund</p>
          <h1 className="mt-2 font-display text-4xl leading-tight text-forest-950">Community round-ups: 3 birr at a time.</h1>
          <p className="mt-4 text-muted">How a partner payment app could offer round-ups (simulated). Switch them on, then tap a purchase. Watch the fund total change here and on the caseworker dashboard at the same moment.</p>
        </div>
      )}
      <div style={{ transform: `scale(${scale})` }}>
        <PhoneFrame force={force}><FundApp /></PhoneFrame>
      </div>
    </div>
  )
}
