import { useState } from 'react'
import { X, ChevronLeft, Loader2, CheckCircle2, Sprout } from 'lucide-react'
import { api } from '../lib/api'

const AMOUNTS = [2000, 5000, 10000, 20000]

// Recovery support for longer-term needs. A caseworker approves or rejects every request.
export default function RecoveryForm({ t, lang, go, onExit }) {
  const [purpose, setPurpose] = useState('')
  const [amount, setAmount] = useState(0)
  const [note, setNote] = useState('')
  const [phase, setPhase] = useState('form')
  const [error, setError] = useState('')
  const am = lang === 'am'

  async function send() {
    setPhase('sending'); setError('')
    try {
      await api('/s/recovery', { method: 'POST', body: { purpose, amount, ...(note.trim() ? { note: note.trim() } : {}) } })
      setPhase('sent')
      setTimeout(() => go('home'), 2000)
    } catch (e) { setError(e.message); setPhase('form') }
  }

  if (phase === 'sent') {
    return (
      <div className="grid h-full place-items-center bg-sand-100 p-8 text-center">
        <div className="slide-in">
          <CheckCircle2 className="mx-auto text-forest-700" size={54} />
          <p className={`mt-4 font-display text-xl text-forest-900 ${am ? 'am' : ''}`}>{t.recoverySent}</p>
          <p className={`mt-2 text-sm text-muted ${am ? 'am' : ''}`}>{t.recoverySentNote}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`flex h-full flex-col bg-sand-100 ${am ? 'am' : ''}`}>
      <header className="flex items-center justify-between border-b border-sand-200 bg-white px-3 py-3 text-ink">
        <div className="flex items-center gap-1">
          <button onClick={() => go('home')} className="rounded-full p-1.5 hover:bg-sand-100" aria-label={t.back}><ChevronLeft size={20} /></button>
          <div><p className="font-semibold leading-tight">{t.goals}</p><p className="text-[11px] text-muted">{t.recoveryTitle}</p></div>
        </div>
        <button onClick={onExit} className="flex items-center gap-1 rounded-full border border-sand-300 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-sand-100"><X size={14} /> {t.exit}</button>
      </header>

      <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
        <p className="flex items-start gap-2 px-1 text-[13px] text-muted"><Sprout size={16} className="mt-0.5 shrink-0 text-forest-700" /> {t.recoveryIntro}</p>
        <div className="rounded-xl bg-white p-3.5">
          <p className="mb-2 text-[13px] font-medium">{t.purpose}</p>
          <div className="space-y-1.5">
            {Object.entries(t.purposes).map(([id, label]) => (
              <button key={id} onClick={() => setPurpose(id)}
                className={`block w-full rounded-lg border px-3 py-2 text-left text-[13px] ${purpose === id ? 'border-forest-800 bg-forest-800 text-white' : 'border-sand-300 hover:bg-sand-100'}`}>{label}</button>
            ))}
          </div>
        </div>
        <div className="rounded-xl bg-white p-3.5">
          <p className="mb-2 text-[13px] font-medium">{t.howMuch}</p>
          <div className="grid grid-cols-2 gap-2">
            {AMOUNTS.map((a) => (
              <button key={a} onClick={() => setAmount(a)}
                className={`rounded-lg border py-2 text-[13px] font-semibold ${amount === a ? 'border-forest-800 bg-forest-800 text-white' : 'border-sand-300'}`}>{a.toLocaleString()} {am ? 'ብር' : 'ETB'}</button>
            ))}
          </div>
        </div>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={300} placeholder={t.noteOpt}
          className="w-full resize-none rounded-xl border border-sand-300 bg-white p-3 text-[13px] outline-none focus:border-forest-600" />
        {error && <p className="px-1 text-xs text-danger-700">{error}</p>}
      </div>

      <div className="border-t border-sand-200 bg-white p-4">
        <button disabled={!purpose || !amount || phase === 'sending'} onClick={send}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-800 py-3 font-semibold text-white disabled:bg-sand-300">
          {phase === 'sending' && <Loader2 size={16} className="animate-spin" />} {t.sendRequest}
        </button>
      </div>
    </div>
  )
}
