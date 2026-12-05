import { X, LifeBuoy, Lock, ShieldCheck, MessageCircleQuestion, Wallet, Sprout } from 'lucide-react'
import { etb0 } from '../lib/i18n'
import { TEXT, helperMessages } from '../lib/progress'
import CaseProgress from './CaseProgress'

const STATUS_TONE = {
  pending: 'bg-marigold-soft text-ink',
  approved: 'bg-spruce-soft text-spruce',
  rejected: 'bg-canvas text-muted',
}

// Private support area. Header reads like an ordinary "Savings goals" page so a
// quick glance over her shoulder reveals nothing unusual. Same visual language as cover.
export default function SecretHome({ priv, t, lang, go, onExit }) {
  const am = lang === 'am'
  const statusLabel = { pending: t.statusPending, approved: t.statusApproved, rejected: t.statusRejected }
  const words = TEXT[lang] ?? TEXT.en
  const notes = helperMessages(priv.messages)
  const emergency = priv.progress?.assistance?.emergency

  return (
    <div className={`font-phone flex h-full flex-col bg-canvas ${am ? 'am' : ''}`}>
      <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-3 text-ink">
        <div>
          <p className="text-base font-semibold leading-tight">{t.goals}</p>
          <p className="text-xs text-muted">{t.personal}</p>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="flex h-12 items-center gap-1.5 rounded-full border border-line px-4 text-sm font-medium text-ink hover:bg-canvas"
        >
          <X size={16} strokeWidth={1.75} /> {t.exit}
        </button>
      </header>

      <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
        <div className="grid grid-cols-[1.4fr_1fr] gap-2">
          <button
            type="button"
            onClick={() => go('help')}
            className="flex min-h-12 items-center justify-center gap-2 rounded-[10px] bg-risk-high py-3.5 text-base font-semibold text-white"
          >
            <LifeBuoy size={18} strokeWidth={1.75} /> {t.needHelp}
          </button>
          <button
            type="button"
            onClick={() => go('guide')}
            className="flex min-h-12 items-center justify-center gap-1.5 rounded-[10px] border-2 border-spruce bg-surface py-3 text-sm font-semibold text-spruce"
          >
            <MessageCircleQuestion size={16} strokeWidth={1.75} /> {am ? 'ጠይቂ' : 'Ask'}
          </button>
        </div>

        {priv.progress && <CaseProgress progress={priv.progress} lang={lang} notes={notes} />}

        <div className="rounded-[10px] border border-line bg-surface p-4" data-testid="wallet">
          <div className="flex items-start justify-between">
            <p className="flex items-center gap-1.5 text-base font-semibold">
              <Wallet size={16} strokeWidth={1.75} className="text-spruce" /> {t.wallet}
            </p>
          </div>
          <p className="mt-1 font-tabular text-[26px] font-semibold leading-tight text-spruce">{etb0(priv.wallet.balance)}</p>
          <p className="text-xs text-muted">{t.walletNote}</p>
          {!emergency && priv.recovery.length === 0 && (
            <p className="mt-2 text-sm text-muted">{t.walletEmpty}</p>
          )}
          {emergency && (
            <div className="mt-2 border-t border-line pt-2 text-sm">
              <p>{t.emergencyGrant}: <b>{etb0(emergency.amount)}</b></p>
              <p className="text-xs text-muted">
                {words.method[emergency.method]}
                {emergency.voucher ? ` · ${words.voucher[emergency.voucher]}` : ''}
              </p>
              {emergency.voucher === 'waiting' && notes.voucher && (
                <p className="mt-1 rounded-[6px] bg-spruce-soft p-2 text-sm">
                  {notes.voucher.text[lang] ?? notes.voucher.text.en}
                </p>
              )}
            </div>
          )}
          {priv.pathway !== 'none' && (
            <button
              type="button"
              onClick={() => go('recovery')}
              className="mt-3 flex min-h-12 w-full items-center justify-center gap-1.5 rounded-[10px] bg-canvas py-2.5 text-base font-semibold text-spruce"
            >
              <Sprout size={16} strokeWidth={1.75} /> {t.recoveryAsk}
            </button>
          )}
          {priv.recovery.length > 0 && (
            <ul className="mt-2 space-y-1 border-t border-line pt-2">
              {priv.recovery.slice(0, 3).map((g) => (
                <li key={g.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate">{t.recoveryGrant}: {t.purposes[g.purpose]} · {g.amount.toLocaleString()}</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_TONE[g.status]}`}>{statusLabel[g.status]}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={() => go('plan')}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-[10px] border border-line bg-surface py-3 text-sm font-medium text-ink"
        >
          <ShieldCheck size={16} strokeWidth={1.75} className="text-spruce" /> {t.safetyPlan}
        </button>

        <p className="flex items-start gap-1.5 px-1 pb-2 text-xs text-muted">
          <Lock size={12} strokeWidth={1.75} className="mt-0.5 shrink-0" />
          {am ? 'በፍጥነት ለመውጣት ባዶ ቦታ 3 ጊዜ መታ አድርጊ' : 'Triple-tap empty space or shake to leave instantly'}
        </p>
      </div>
    </div>
  )
}
