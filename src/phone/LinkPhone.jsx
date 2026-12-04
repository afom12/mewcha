import { useState } from 'react'
import { Loader2, Smartphone } from 'lucide-react'
import BankMark from './BankMark'
import { api } from '../lib/api'

// One-time step, like activating any banking app on a new phone.
export default function LinkPhone({ t, lang, setLang, onLinked }) {
  const [phone, setPhone] = useState('0900000001')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const am = lang === 'am'

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try { await api('/s/link', { method: 'POST', body: { phone, pin } }); onLinked() }
    catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} className={`flex h-full flex-col bg-forest-900 px-7 text-sand-50 ${am ? 'am' : ''}`}>
      <div className="flex justify-end pt-3">
        <button type="button" onClick={() => setLang(am ? 'en' : 'am')} className="rounded-full border border-sand-50/25 px-3 py-1 text-xs">{t.lang}</button>
      </div>
      <div className="mt-8 flex flex-col items-center text-center">
        <BankMark size={52} />
        <p className="mt-4 font-display text-2xl">Enat Bank</p>
        <p className="mt-1 text-sm text-forest-200">{am ? 'ይህን ስልክ ከሂሳብዎ ጋር ያገናኙ' : 'Activate mobile banking on this phone'}</p>
      </div>
      <label className="mt-10 text-xs text-forest-200">{am ? 'ስልክ ቁጥር' : 'Phone number'}
        <div className="mt-1 flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5">
          <Smartphone size={16} className="text-gold-500" />
          <input value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} inputMode="tel"
            className="w-full bg-transparent text-base text-sand-50 outline-none" />
        </div>
      </label>
      <label className="mt-4 text-xs text-forest-200">{am ? 'ፒን' : 'PIN'}
        <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" type="password"
          className="mt-1 w-full rounded-xl bg-white/10 px-3 py-2.5 text-base tracking-[0.4em] text-sand-50 outline-none" />
      </label>
      {error && <p className="mt-3 text-sm text-clay-100">{error}</p>}
      <button disabled={busy || pin.length < 4} className="mt-auto mb-10 flex items-center justify-center gap-2 rounded-xl bg-gold-500 py-3 font-semibold text-forest-950 disabled:opacity-50">
        {busy && <Loader2 size={16} className="animate-spin" />} {am ? 'አግብር' : 'Activate'}
      </button>
    </form>
  )
}
