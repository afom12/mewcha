import { useState } from 'react'
import { api } from '../lib/api'
import { timeAgo } from '../lib/i18n'
import { TEXT, stayLines, hasHistory } from '../lib/progress'

const card = 'rounded-xl border border-sand-200 bg-white p-4'
const label = 'mb-2 text-xs font-semibold uppercase tracking-wider text-muted'
const when = (ts, lang) => new Date(ts).toLocaleString(lang === 'am' ? 'am-ET' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

// Her own case, from real records only. Lives in the secret-PIN area.
export default function CaseProgress({ progress: p, lang, notes }) {
  const t = TEXT[lang] ?? TEXT.en
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmWithdraw, setConfirmWithdraw] = useState(null)
  // The private view reloads itself when the server publishes the change.
  async function post(path, body) {
    setBusy(true); setError('')
    try { await api(path, { method: 'POST', body }) } catch (e) { setError(e.message) } finally { setBusy(false); setConfirmWithdraw(null) }
  }
  const answer = (id, decision) => post(`/s/referrals/${id}`, { decision })
  const waiting = p.request && !p.request.seenAt
  // "What happens next" already says it, so the accommodation card does not repeat it.
  const stay = stayLines(p.accommodation, lang).filter((line) => !(p.next === 'follow_up' && line === t.followUp))
  const button = 'rounded-lg px-3 py-2 text-[12.5px] font-semibold disabled:opacity-50'

  return (
    <div className="space-y-3" data-testid="case-progress">
      <div className={card}>
        <p className={label}>{t.title}</p>
        <p className="text-sm font-semibold">{t.stage[p.stage]}</p>
        {p.infoRequested && p.next !== 'info_needed' && <p className="mt-2 rounded-lg bg-gold-100 p-2 text-[12.5px]">{t.infoNeeded}</p>}
        <p className="mt-2 text-[12.5px]"><b>{t.nextTitle}:</b> {t.next[p.next]}</p>
        {notes.training && <p className="mt-2 text-[12.5px]">{notes.training.text[lang] ?? notes.training.text.en}</p>}
        <p className="mt-1 text-[11px] text-muted">{t.updated}: {timeAgo(p.updatedAt, lang)}</p>
      </div>

      {(p.accommodation || p.safePlaceRecorded) && (
        <div className={card}>
          <p className={label}>{t.stayTitle}</p>
          {stay.map((line) => <p key={line} className="text-[13px]">{line}</p>)}
          {p.safePlaceRecorded && <p className="mt-1 text-[13px]">{notes.safePlace ? notes.safePlace.text[lang] ?? notes.safePlace.text.en : t.safePlace}</p>}
        </div>
      )}

      {p.referrals.length > 0 && (
        <div className={card}>
          <p className={label}>{t.referrals}</p>
          <ul className="space-y-3">
            {p.referrals.map((r) => (
              <li key={r.id} className="text-[13px]">
                <p className="font-semibold">{r.service}</p>
                <p className="text-[12px] text-muted">{(r.serviceType === 'shelter' && t.shelterRef[r.status]) || t.ref[r.status]}</p>
                {r.summary && <p className="mt-1 rounded-lg bg-sand-100 p-2 text-[12px]"><span className="block text-muted">{r.status === 'proposed' ? t.shared : t.sharedNow}</span>{r.summary}</p>}
                {r.status === 'proposed' && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button disabled={busy} onClick={() => answer(r.id, 'consent')} className={`${button} bg-forest-700 text-white`}>{t.consent}</button>
                    <button disabled={busy} onClick={() => answer(r.id, 'decline')} className={`${button} border border-sand-300`}>{t.decline}</button>
                  </div>
                )}
                {['sent', 'accepted'].includes(r.status) && (
                  <button disabled={busy} onClick={() => (confirmWithdraw === r.id ? answer(r.id, 'withdraw') : setConfirmWithdraw(r.id))}
                    className="mt-1 text-[12px] font-semibold text-muted underline">{confirmWithdraw === r.id ? t.withdrawAsk : t.withdraw}</button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {p.stage !== 'closed' && (
        <div className={card}>
          <div className="grid grid-cols-2 gap-2">
            <button disabled={busy || waiting} onClick={() => post('/s/requests', { kind: 'update' })} className={`${button} border border-sand-300`}>{t.askUpdate}</button>
            <button disabled={busy || (waiting && p.request.kind === 'sooner')} onClick={() => post('/s/requests', { kind: 'sooner' })} className={`${button} bg-clay-600 text-white`}>{t.askSooner}</button>
          </div>
          {p.request && <p role="status" className="mt-2 rounded-lg bg-forest-100 p-2 text-[12px] font-semibold">{(waiting ? t.sent : t.seen)[p.request.kind]} <span className="font-normal text-muted">{when(waiting ? p.request.createdAt : p.request.seenAt, lang)}</span></p>}
          <p className="mt-2 text-[11px] text-muted">{t.notEmergency}</p>
        </div>
      )}
      {error && <p role="alert" className="text-[12.5px] text-danger-700">{error}</p>}

      {hasHistory(p.timeline) && (
        <details className={card}>
          <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wider text-muted">{t.history}</summary>
          <ul className="mt-2 space-y-2">
            {[...p.timeline].reverse().map((e, i) => (
              <li key={i} className="text-[12.5px]">{t.event[e.kind] ?? e.kind}{e.service ? `: ${e.service}` : ''}<time className="block text-[10.5px] text-muted">{when(e.ts, lang)}</time></li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
