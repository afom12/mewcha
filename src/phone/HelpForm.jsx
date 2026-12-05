import { useState } from 'react'
import { X, ChevronLeft, ShieldCheck, Loader2, CheckCircle2 } from 'lucide-react'
import { api } from '../lib/api'
import { QUESTIONS, scoreRisk } from '../lib/risk'
import { encryptForOrg, orgPublicKey } from '../lib/crypto'

export default function HelpForm({ t, lang, go, onExit }) {
  const [fullName, setFullName] = useState('')
  const [answers, setAnswers] = useState({})
  const [safeTime, setSafeTime] = useState('afternoon')
  const [note, setNote] = useState('')
  const [phase, setPhase] = useState('form') // form | sending | sent
  const [error, setError] = useState('')
  const am = lang === 'am'
  const nameOk = fullName.trim().length >= 2
  const answered = nameOk && QUESTIONS.every((q) => typeof answers[q.id] === 'boolean')

  async function send() {
    if (!nameOk) { setError(am ? 'ሙሉ ስምሽን አስገቢ።' : 'Enter your full name.'); return }
    setPhase('sending'); setError('')
    try {
      // 1. Priority is worked out on the phone. 2. Answers are encrypted on the phone.
      // 3. Only ciphertext and the priority level are sent to the server.
      const risk = scoreRisk(answers)
      const encrypted = await encryptForOrg({ answers, note: note.trim(), lang }, await orgPublicKey())
      await api('/s/help', {
        method: 'POST',
        body: {
          fullName: fullName.trim(),
          risk: { level: risk.level, score: risk.score, max: risk.max },
          safeTime,
          encrypted,
        },
      })
      setPhase('sent')
      setTimeout(() => go('home'), 2200)
    } catch (e) {
      setError(e.message); setPhase('form')
    }
  }

  if (phase === 'sent') {
    return (
      <div className="grid h-full place-items-center bg-sand-100 p-8 text-center">
        <div className="slide-in">
          <CheckCircle2 className="mx-auto text-forest-700" size={54} />
          <p className="mt-4 font-display text-xl text-forest-900">{am ? 'በሚስጥር ተልኳል' : 'Sent privately'}</p>
          <p className="mt-2 text-sm text-muted">{am ? 'ረዳትሽ በመረጥሽው ሰዓት ይደውላል።' : 'A helper will call you at the time you chose.'}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`flex h-full flex-col bg-sand-100 ${am ? 'am' : ''}`}>
      <header className="flex items-center justify-between border-b border-sand-200 bg-white px-3 py-3 text-ink">
        <div className="flex items-center gap-1">
          <button onClick={() => go('home')} className="rounded-full p-1.5 hover:bg-sand-100" aria-label={t.back}><ChevronLeft size={20} /></button>
          <div><p className="font-semibold leading-tight">{t.goals}</p><p className="text-[11px] text-muted">{t.quickQ}</p></div>
        </div>
        <button onClick={onExit} className="flex items-center gap-1 rounded-full border border-sand-300 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-sand-100"><X size={14} /> {t.exit}</button>
      </header>

      <div className="no-scrollbar flex-1 space-y-2 overflow-y-auto p-4">
        <label className="block rounded-xl bg-white px-3.5 py-3">
          <span className="text-[13px] font-medium">{t.fullName}</span>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            maxLength={80}
            autoComplete="name"
            placeholder={t.fullNamePh}
            className="mt-2 w-full rounded-lg border border-sand-300 px-3 py-2 text-[13px] outline-none focus:border-forest-600"
          />
          <span className="mt-1.5 block text-[11px] text-muted">{t.fullNameHint}</span>
        </label>
        {QUESTIONS.map((q) => (
          <div key={q.id} className="flex items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-3" data-question={q.id}>
            <span className="text-[13px] leading-snug">{q[lang]}</span>
            <div className="flex shrink-0 overflow-hidden rounded-lg border border-sand-300 text-xs font-semibold">
              {[true, false].map((v) => (
                <button key={String(v)} onClick={() => setAnswers((a) => ({ ...a, [q.id]: v }))}
                  className={`px-3 py-1.5 transition ${answers[q.id] === v ? 'bg-forest-800 text-white' : 'bg-white text-muted hover:bg-sand-100'}`}>
                  {v ? t.yes : t.no}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="rounded-xl bg-white p-3.5">
          <p className="mb-2 text-[13px] font-medium">{t.safeTime}</p>
          <div className="flex gap-2">
            {['morning', 'afternoon', 'evening'].map((k) => (
              <button key={k} onClick={() => setSafeTime(k)}
                className={`flex-1 rounded-lg border py-1.5 text-xs font-semibold ${safeTime === k ? 'border-forest-800 bg-forest-800 text-white' : 'border-sand-300 text-muted'}`}>{t[k]}</button>
            ))}
          </div>
        </div>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={600}
          placeholder={am ? 'ረዳትሽ ማወቅ ያለበት ነገር ካለ (አማራጭ)' : 'Anything your helper should know? (optional)'}
          className="w-full resize-none rounded-xl border border-sand-300 bg-white p-3 text-[13px] outline-none focus:border-forest-600" />
        <p className="flex items-start gap-1.5 px-1 text-[11px] leading-snug text-forest-700"><ShieldCheck size={14} className="mt-px shrink-0" /> {t.privacyNote}</p>
        {error && <p className="px-1 text-xs text-danger-700">{error}</p>}
      </div>

      <div className="border-t border-sand-200 bg-white p-4">
        <button disabled={!answered || phase === 'sending'} onClick={send}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-clay-600 py-3 font-semibold text-white transition hover:bg-clay-700 disabled:cursor-not-allowed disabled:bg-sand-300">
          {phase === 'sending' && <Loader2 size={16} className="animate-spin" />} {t.sendSecret}
        </button>
      </div>
    </div>
  )
}
