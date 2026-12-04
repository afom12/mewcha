import { useState } from 'react'
import { Link } from 'react-router-dom'
import { RotateCcw, ArrowLeft } from 'lucide-react'
import { api } from '../lib/api'
import { clearSessionKey } from '../lib/crypto'

const LEFT = [['phone', 'Selam’s phone', '/phone?frame=1'], ['ussd', 'Basic phone', '/ussd'], ['fund', 'Fund', '/fund?frame=1']]
const RIGHT = [['dashboard', 'Caseworker'], ['provider', 'Provider'], ['branch', 'Service point'], ['admin', 'Impact']]

function Tabs({ items, value, onChange }) {
  return (
    <div className="flex items-center gap-1 rounded-lg bg-white/8 p-1 text-xs">
      {items.map(([id, label]) => (
        <button key={id} onClick={() => onChange(id)} className={`rounded-md px-3 py-1.5 font-semibold ${value === id ? 'bg-sand-50 text-forest-950' : 'hover:bg-white/10'}`}>{label}</button>
      ))}
    </div>
  )
}

// Presenter view: the survivor's side on the left and any staff portal on the right.
// They are separate apps talking to the same server, updating live.
export default function StagePage() {
  const [left, setLeft] = useState('phone')
  const [right, setRight] = useState('dashboard')
  const [key, setKey] = useState(0)

  async function reset() {
    await api('/demo/reset', { method: 'POST' })
    clearSessionKey()
    setKey((k) => k + 1)
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-forest-950 lg:overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2.5 text-sand-100 sm:gap-3 sm:px-5">
        <Link to="/" className="rounded-md p-1.5 hover:bg-white/10" aria-label="Home"><ArrowLeft size={18} /></Link>
        <p className="font-display text-lg text-sand-50">Mewcha <span className="am text-forest-200">መውጫ</span></p>
        <Tabs items={LEFT} value={left} onChange={setLeft} />
        <span className="hidden text-forest-200 sm:inline">⇄</span>
        <Tabs items={RIGHT} value={right} onChange={setRight} />
        <button onClick={reset} className="ml-auto flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/10">
          <RotateCcw size={13} /> Reset demo
        </button>
      </div>
      <div className="flex flex-col gap-3 px-3 pb-3 lg:min-h-0 lg:flex-1 lg:flex-row">
        <iframe key={`l${key}${left}`} title="Survivor" src={LEFT.find((l) => l[0] === left)[2]}
          className={`h-[760px] w-full shrink-0 rounded-xl bg-sand-100 lg:h-full ${left === 'ussd' ? 'lg:w-[340px]' : 'lg:w-[400px]'}`} />
        <iframe key={`r${key}${right}`} title="Staff portal" src={`/${right}`} className="h-[900px] w-full rounded-xl bg-sand-100 lg:h-full lg:min-w-0 lg:flex-1" />
      </div>
    </div>
  )
}
