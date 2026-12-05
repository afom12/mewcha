import { useState } from 'react'
import { X, ChevronLeft, Send, Loader2, Sparkles, MapPin, Phone, Clock, BookOpen } from 'lucide-react'
import { api } from '../lib/api'

const SUGGEST = {
  en: ['Do I have to go to the police?', 'I have no bank account. Can I get money?', 'Where can I see a doctor?', 'Someone is sharing my photos online'],
  am: ['ለፖሊስ መናገር ግዴታ ነው?', 'የባንክ ሂሳብ የለኝም፣ ገንዘብ ማግኘት እችላለሁ?', 'ሐኪም የት ማየት እችላለሁ?', 'ፎቶዬን በኢንተርኔት እያሰራጩ ነው'],
}

// AI help guide. It answers ONLY from approved information and the verified service directory.
// Her question is not stored on the server.
export default function HelpGuide({ t, lang, go, onExit }) {
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState(null)
  const [error, setError] = useState('')
  const am = lang === 'am'

  async function ask(question) {
    const text = (question ?? q).trim()
    if (text.length < 2) return
    setQ(text); setBusy(true); setError('')
    try { setRes(await api('/s/guide', { method: 'POST', body: { question: text, lang } })) }
    catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  return (
    <div className={`flex h-full flex-col bg-sand-100 ${am ? 'am' : ''}`}>
      <header className="flex items-center justify-between border-b border-sand-200 bg-white px-3 py-3 text-ink">
        <div className="flex items-center gap-1">
          <button onClick={() => go('home')} className="rounded-full p-1.5 hover:bg-sand-100" aria-label={t.back}><ChevronLeft size={20} /></button>
          <div><p className="font-semibold leading-tight">{t.goals}</p><p className="text-[11px] text-muted">{am ? 'ጥያቄና መልስ' : 'Questions & answers'}</p></div>
        </div>
        <button onClick={onExit} className="flex items-center gap-1 rounded-full border border-sand-300 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-sand-100"><X size={14} /> {t.exit}</button>
      </header>

      <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
        {!res && !busy && (
          <>
            <p className="px-1 text-[13px] text-muted">{am ? 'ስለ መብትሽ ወይም የት እርዳታ እንደምታገኚ ጠይቂ። ጥያቄሽ አይቀመጥም።' : 'Ask about your rights or where to find help. Your question is not saved.'}</p>
            <div className="space-y-2">
              {SUGGEST[lang].map((s) => (
                <button key={s} onClick={() => ask(s)} className="block w-full rounded-xl bg-white px-3.5 py-2.5 text-left text-[13px] hover:bg-forest-100/50">{s}</button>
              ))}
            </div>
          </>
        )}
        {busy && <div className="flex items-center gap-2 px-1 text-sm text-muted"><Loader2 size={16} className="animate-spin" /> {am ? 'መልስ እየፈለግኩ ነው…' : 'Finding an answer…'}</div>}
        {res && !busy && (
          <div className="slide-in space-y-3">
            <p className="rounded-xl bg-forest-800/5 px-3.5 py-2 text-[13px] font-medium text-forest-900">“{q}”</p>
            <div className="rounded-xl border border-sand-200 bg-white p-4">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-gold-600"><Sparkles size={13} /> {am ? 'መልስ' : 'Answer'}</p>
              <p className="text-[14px] leading-relaxed">{res.answer}</p>
            </div>
            <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted">{am ? 'ምንጮች (የተረጋገጡ)' : 'Sources (verified)'}</p>
            {res.sources.map((s) => (
              <div key={s.id} className="rounded-xl border border-sand-200 bg-white p-3">
                <p className="flex items-center gap-1.5 text-[13px] font-semibold">{s.kind === 'service' ? <MapPin size={13} className="text-clay-600" /> : <BookOpen size={13} className="text-forest-700" />} {s.title}</p>
                {s.kind === 'service' ? (
                  <div className="mt-1 space-y-0.5 text-[12px] text-muted">
                    <p>{s.type} · {s.area}</p>
                    {s.phone && <p className="flex items-center gap-1"><Phone size={11} /> {s.phone}</p>}
                    {s.hours && <p className="flex items-center gap-1"><Clock size={11} /> {s.hours}</p>}
                  </div>
                ) : <p className="mt-1 text-[12px] leading-snug text-muted">{s.text}</p>}
              </div>
            ))}
            <button onClick={() => go('help')} className="w-full rounded-xl bg-clay-600 py-2.5 text-sm font-semibold text-white">{t.needHelp}</button>
          </div>
        )}
        {error && <p className="text-xs text-danger-700">{error}</p>}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); ask() }} className="flex gap-2 border-t border-sand-200 bg-white p-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} placeholder={am ? 'ጥያቄሽን ጻፊ…' : 'Type your question…'}
          className="min-w-0 flex-1 rounded-xl border border-sand-300 px-3 py-2 text-[13px] outline-none focus:border-forest-600" />
        <button disabled={busy} className="grid h-10 w-10 place-items-center rounded-xl bg-forest-800 text-white disabled:opacity-50" aria-label="Ask"><Send size={16} /></button>
      </form>
    </div>
  )
}
