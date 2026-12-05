import { useState } from 'react'
import { Delete, Loader2, Lock, Trash2 } from 'lucide-react'
import { api, useLive } from '../../lib/api'

// ---- One-time setup: links this phone to her record. Looks like turning on a notes backup.
export function NotesSetup({ c, onLinked }) {
  const [phone, setPhone] = useState('0900000001')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try { await api('/s/link', { method: 'POST', body: { phone, pin } }); onLinked() }
    catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} className="px-5 pb-6 pt-4">
      <Lock size={22} className="text-forest-700" />
      <p className="mt-3 text-lg font-semibold">{c.setupTitle}</p>
      <p className="mt-1 text-sm text-muted">{c.setupText}</p>
      <label className="mt-5 block text-xs font-medium text-muted">{c.phone}
        <input value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} inputMode="tel"
          className="mt-1 h-12 w-full rounded-lg border border-sand-300 bg-white px-3 text-base text-ink outline-none focus:border-forest-700" />
      </label>
      <label className="mt-3 block text-xs font-medium text-muted">{c.pin}
        <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" type="password"
          className="mt-1 h-12 w-full rounded-lg border border-sand-300 bg-white px-3 text-base tracking-[0.4em] text-ink outline-none focus:border-forest-700" />
      </label>
      {error && <p role="alert" className="mt-3 text-sm text-danger-700">{error}</p>}
      <button disabled={busy || pin.length < 4} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-forest-700 font-semibold text-white disabled:opacity-40">
        {busy && <Loader2 size={16} className="animate-spin" />} {c.setup}
      </button>
    </form>
  )
}

// ---- PIN pad for the private notes. Three PINs, one screen; only the server knows which was used.
export function NotesLock({ c, onPin }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function press(d) {
    if (busy) return
    setError('')
    const next = (pin + d).slice(0, 4)
    setPin(next)
    if (next.length === 4) {
      setBusy(true)
      const r = await onPin(next)
      if (!r.ok) { setError(r.error || c.wrongPin); setPin('') }
      setBusy(false)
    }
  }

  return (
    <div className="flex h-full flex-col items-center px-5 pb-6 pt-6">
      <Lock size={22} className="text-forest-700" />
      <p className="mt-3 text-base font-semibold">{c.notesLocked}</p>
      <p className="text-sm text-muted">{c.enterPin}</p>
      <div className={`mt-5 flex gap-4 ${error ? 'animate-[shake_.3s]' : ''}`}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-3.5 w-3.5 rounded-full border-2 border-forest-700 ${i < pin.length ? 'bg-forest-700' : ''}`} />
        ))}
      </div>
      <p role="alert" className="mt-2 h-4 text-xs text-danger-700">{error}</p>
      <div className="mt-auto grid w-64 grid-cols-3 gap-x-6 gap-y-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <Key key={d} onClick={() => press(d)}>{d}</Key>)}
        <span />
        <Key onClick={() => press('0')}>0</Key>
        <Key muted onClick={() => setPin((p) => p.slice(0, -1))} aria-label="Delete"><Delete size={20} /></Key>
      </div>
      <style>{'@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}'}</style>
    </div>
  )
}

function Key({ children, muted, ...rest }) {
  return (
    <button {...rest} className={`grid h-16 w-16 place-items-center rounded-full text-2xl font-medium active:scale-95 ${muted ? 'text-muted' : 'bg-sand-100 text-ink hover:bg-sand-200'}`}>
      {children}
    </button>
  )
}

// ---- Her ordinary notes. Real and editable: nothing she has to explain.
export function NotesList({ c, onLock }) {
  const notes = useLive('/s/notes', ['survivor'])
  const [text, setText] = useState('')
  const add = async (e) => {
    e.preventDefault()
    if (!text.trim()) return
    await api('/s/notes', { method: 'POST', body: { text } }); setText(''); notes.reload()
  }
  const remove = async (id) => { await api(`/s/notes/${id}`, { method: 'DELETE' }); notes.reload() }

  return (
    <div className="px-4 pb-6 pt-1">
      <div className="flex items-center justify-between">
        <p className="text-[15px] font-semibold">{c.notesTitle}</p>
        <button onClick={onLock} className="flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-forest-700 hover:bg-forest-100"><Lock size={14} /> {c.lock}</button>
      </div>
      <form onSubmit={add} className="mt-2 flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={c.addNote} maxLength={300}
          className="h-11 min-w-0 flex-1 rounded-lg border border-sand-300 bg-white px-3 text-[15px] outline-none focus:border-forest-700" />
        <button className="h-11 rounded-lg bg-forest-700 px-4 text-sm font-semibold text-white">{c.add}</button>
      </form>
      {!notes.data ? <Loader2 className="mx-auto mt-6 animate-spin text-muted" /> : notes.data.notes.length === 0
        ? <p className="mt-6 text-center text-sm text-muted">{c.empty}</p>
        : (
          <ul className="mt-3 divide-y divide-sand-200" data-testid="notes">
            {notes.data.notes.map((n) => (
              <li key={n.id} className="flex items-start justify-between gap-3 py-3">
                <span className="text-[15px] leading-snug">{n.text}</span>
                <button onClick={() => remove(n.id)} aria-label={c.del} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted hover:bg-sand-100 hover:text-danger-700"><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
        )}
    </div>
  )
}
