import { useEffect, useRef, useState } from 'react'
import { Phone, PhoneOff, Loader2 } from 'lucide-react'

const CODE = '*889#'
const SIM = '+251900000001'

// A feature-phone simulator that talks to the USSD endpoint (/api/ussd), using the same
// protocol telecom aggregators use. Connecting a real short code needs no code changes.
export default function UssdPage() {
  const [screen, setScreen] = useState({ id: 'idle', text: '' }) // idle | con | end
  const [input, setInput] = useState('')
  const [inputs, setInputs] = useState([])
  const [busy, setBusy] = useState(false)
  const session = useRef(null)
  const masked = screen.id === 'con' && /PIN/.test(screen.text)

  async function call(nextInputs) {
    setBusy(true)
    try {
      const r = await fetch('/api/ussd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ sessionId: session.current, serviceCode: CODE, phoneNumber: SIM, text: nextInputs.join('*') }),
      })
      const text = await r.text()
      const done = text.startsWith('END')
      setScreen({ id: done ? 'end' : 'con', text: text.replace(/^(CON|END)\s?/, '') })
      setInputs(done ? [] : nextInputs)
    } catch {
      setScreen({ id: 'end', text: 'Network error.' })
    } finally {
      setInput(''); setBusy(false)
    }
  }

  function send() {
    if (busy) return
    if (screen.id === 'idle') {
      if (input !== CODE) { setScreen({ id: 'end', text: `Unknown code. Dial ${CODE}` }); setInput(''); return }
      session.current = crypto.randomUUID()
      return call([])
    }
    if (screen.id === 'con' && input) return call([...inputs, input])
  }
  const hangUp = () => { setScreen({ id: 'idle', text: '' }); setInput(''); setInputs([]) }
  const press = (k) => {
    if (screen.id === 'end') { hangUp(); setInput(k); return }
    setInput((s) => (s + k).slice(0, 12))
  }

  // Laptop keyboard: digits, * and # type; Enter = green key; Backspace = DEL; Esc = red key.
  const handler = useRef(null)
  useEffect(() => {
    handler.current = (e) => {
      if (e.target.closest?.('input, textarea')) return
      if (/^[0-9*#]$/.test(e.key)) { e.preventDefault(); press(e.key) }
      else if (e.key === 'Enter') { e.preventDefault(); send() }
      else if (e.key === 'Backspace') { e.preventDefault(); setInput((s) => s.slice(0, -1)) }
      else if (e.key === 'Escape') hangUp()
    }
  })
  useEffect(() => {
    const h = (e) => handler.current(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  return (
    <div className="paper flex h-full min-h-full items-center justify-center gap-14 overflow-auto p-6">
      <div className="hidden max-w-sm lg:block">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">For basic phones · simulated USSD</p>
        <h1 className="mt-2 font-display text-4xl leading-tight text-forest-950">No smartphone. No internet. Still safe.</h1>
        <ol className="mt-5 space-y-2 text-sm text-muted">
          <li>1. Dial <b className="text-ink">{CODE}</b> and press the green key (or Enter).</li>
          <li>2. Choose <b className="text-ink">3</b> (Savings goals).</li>
          <li>3. Secret PIN <b className="text-ink">5678</b> opens the assistance menu; <b className="text-ink">1</b> requests help.</li>
          <li>4. Danger PIN <b className="text-ink">4321</b> looks normal but raises a dashboard alert.</li>
          <li>5. Press <b className="text-ink">9</b> on the first menu for Amharic (አማርኛ).</li>
        </ol>
        <p className="mt-3 text-xs text-muted">Simulated: no telecom gateway is connected. The endpoint accepts the standard aggregator request format, so a real gateway can be plugged in later.</p>
        <p className="mt-4 text-xs text-muted">SIM: {SIM} · Enter = green key · Esc = red key</p>
      </div>

      <div className="w-[260px] rounded-[38px] bg-[#2a2d31] p-5 pb-7 shadow-[0_30px_60px_-20px_rgba(15,27,45,0.5)] ring-1 ring-black/40">
        <p className="mb-3 text-center text-[11px] font-semibold tracking-[0.3em] text-sand-400">FEATURE PHONE</p>
        <div className="h-48 overflow-hidden rounded-lg bg-[#cfd8b6] p-3 font-mono text-[12.5px] leading-[1.45] text-[#26351c] shadow-inner">
          {screen.id === 'idle' && !input && <p className="opacity-60">Dial {CODE}<br />then press the green key</p>}
          {busy && <Loader2 size={14} className="animate-spin" />}
          <pre className="whitespace-pre-wrap font-mono">{screen.id === 'idle' ? '' : screen.text}</pre>
          {screen.id !== 'end' && <p className="mt-1 font-bold">{masked ? '•'.repeat(input.length) : input}<span className="animate-pulse">_</span></p>}
          {screen.id === 'end' && <p className="mt-2 opacity-60">Press any key to dial again</p>}
        </div>
        <div className="mt-4 flex justify-between px-1">
          <button onClick={send} className="flex h-10 w-20 items-center justify-center rounded-full bg-forest-600 text-white hover:bg-forest-700" aria-label="Call / send"><Phone size={18} /></button>
          <button onClick={() => setInput((s) => s.slice(0, -1))} className="h-10 w-14 rounded-full bg-[#3d4147] text-xs font-semibold text-sand-200">DEL</button>
          <button onClick={hangUp} className="flex h-10 w-20 items-center justify-center rounded-full bg-danger-600 text-white hover:bg-danger-700" aria-label="End"><PhoneOff size={18} /></button>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
            <button key={k} onClick={() => press(k)} className="h-11 rounded-xl bg-[#44484e] text-lg font-semibold text-sand-50 shadow-[inset_0_-2px_0_rgba(0,0,0,0.25)] active:translate-y-px">{k}</button>
          ))}
        </div>
      </div>
    </div>
  )
}
