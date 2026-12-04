import { useRef, useState } from 'react'
import { Delete, Fingerprint } from 'lucide-react'
import BankMark from './BankMark'

export default function LockScreen({ t, lang, setLang, onPin, onHoldForHelp }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const hold = useRef(null)

  // Hold-for-help: if she is too frightened to remember any PIN, she presses and holds
  // the logo for 3 seconds. Nothing visible happens (only a tiny vibration), but help is alerted.
  const startHold = () => {
    clearTimeout(hold.current)
    hold.current = setTimeout(() => { navigator.vibrate?.(35); onHoldForHelp() }, 3000)
  }
  const cancelHold = () => clearTimeout(hold.current)

  async function press(d) {
    if (busy) return
    setError(false)
    const next = (pin + d).slice(0, 4)
    setPin(next)
    if (next.length === 4) {
      setBusy(true)
      const result = await onPin(next)
      if (!result.ok) { setError(result.error || t.wrongPin); setPin('') }
      setBusy(false)
    }
  }

  return (
    <div className={`flex h-full flex-col bg-forest-900 text-sand-50 ${lang === 'am' ? 'am' : ''}`}>
      <div className="flex justify-end px-5 pt-3">
        <button onClick={() => setLang(lang === 'en' ? 'am' : 'en')} className="rounded-full border border-sand-50/25 px-3 py-1 text-xs text-sand-100 hover:bg-white/10">
          {t.lang}
        </button>
      </div>
      <div className="flex flex-col items-center pt-8">
        <div onPointerDown={startHold} onPointerUp={cancelHold} onPointerLeave={cancelHold} onContextMenu={(e) => e.preventDefault()}
          className="cursor-default select-none touch-none" data-testid="bank-logo">
          <BankMark size={52} />
        </div>
        <p className="mt-4 font-display text-2xl">Enat Bank</p>
        <p className="text-xs tracking-wide text-forest-200">Mobile Banking</p>
      </div>

      <div className="mt-10 flex flex-col items-center">
        <p className="text-sm text-sand-100">{t.enterPin}</p>
        <div className={`mt-4 flex gap-4 ${error ? 'animate-[shake_.3s]' : ''}`}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`h-3.5 w-3.5 rounded-full border-2 border-gold-500 transition ${i < pin.length ? 'bg-gold-500' : ''}`} />
          ))}
        </div>
        <p className="mt-3 h-4 text-xs text-clay-100">{error || ''}</p>
      </div>

      <div className="mx-auto mt-auto mb-8 grid w-64 grid-cols-3 gap-x-6 gap-y-4">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <Key key={d} onClick={() => press(d)}>{d}</Key>
        ))}
        <Key muted aria-label="Fingerprint"><Fingerprint size={22} /></Key>
        <Key onClick={() => press('0')}>0</Key>
        <Key muted onClick={() => setPin((p) => p.slice(0, -1))} aria-label="Delete"><Delete size={20} /></Key>
      </div>
      <style>{`@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}`}</style>
    </div>
  )
}

function Key({ children, muted, ...rest }) {
  return (
    <button
      {...rest}
      className={`grid h-16 w-16 place-items-center rounded-full text-2xl font-medium transition active:scale-95 ${muted ? 'text-forest-200 hover:bg-white/5' : 'bg-white/8 hover:bg-white/15'}`}
    >
      {children}
    </button>
  )
}
