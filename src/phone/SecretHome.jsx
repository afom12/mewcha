import { X, LifeBuoy, Lock, ShieldCheck, MessageCircleQuestion, Wallet, Sprout } from 'lucide-react'
import { etb0 } from '../lib/i18n'
import { TEXT, helperMessages } from '../lib/progress'
import CaseProgress from './CaseProgress'

const STATUS_TONE = { pending: 'bg-gold-100 text-gold-600', approved: 'bg-forest-100 text-forest-700', rejected: 'bg-sand-200 text-muted' }

// The private support area. Its header reads like an ordinary "Savings goals" page on purpose,
// so a quick glance over her shoulder reveals nothing unusual.
export default function SecretHome({ priv, t, lang, go, onExit }) {
  const am = lang === 'am'
  const statusLabel = { pending: t.statusPending, approved: t.statusApproved, rejected: t.statusRejected }
  const words = TEXT[lang] ?? TEXT.en
  const notes = helperMessages(priv.messages)
  const emergency = priv.progress?.assistance.emergency

  return (
    <div className={`flex h-full flex-col bg-sand-100 ${am ? 'am' : ''}`}>
      <header className="flex items-center justify-between border-b border-sand-200 bg-white px-4 py-3 text-ink">
        <div>
          <p className="font-semibold leading-tight">{t.goals}</p>
          <p className="text-[11px] text-muted">{t.personal}</p>
        </div>
        <button onClick={onExit} className="flex items-center gap-1 rounded-full border border-sand-300 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-sand-100">
          <X size={14} /> {t.exit}
        </button>
      </header>

      <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
        <div className="grid grid-cols-[1.4fr_1fr] gap-2">
          <button onClick={() => go('help')} className="flex items-center justify-center gap-2 rounded-xl bg-clay-600 py-3.5 font-semibold text-white hover:bg-clay-700">
            <LifeBuoy size={18} /> {t.needHelp}
          </button>
          <button onClick={() => go('guide')} className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-forest-800 bg-white py-3 text-[13px] font-semibold text-forest-800 hover:bg-forest-100">
            <MessageCircleQuestion size={16} /> {am ? 'ጠይቂ' : 'Ask'}
          </button>
        </div>

        {priv.progress && <CaseProgress progress={priv.progress} lang={lang} notes={notes} />}

        <div className="rounded-xl border border-sand-200 bg-white p-4" data-testid="wallet">
          <div className="flex items-start justify-between">
            <p className="flex items-center gap-1.5 font-semibold"><Wallet size={16} className="text-forest-700" /> {t.wallet}</p>
          </div>
          <p className="mt-1 font-display text-[26px] leading-tight text-forest-800">{etb0(priv.wallet.balance)}</p>
          <p className="text-[11px] text-muted">{t.walletNote}</p>
          {!emergency && priv.recovery.length === 0 && <p className="mt-2 text-[12px] text-muted">{t.walletEmpty}</p>}
          {emergency && (
            <div className="mt-2 border-t border-sand-200 pt-2 text-[12.5px]">
              <p>{t.emergencyGrant}: <b>{etb0(emergency.amount)}</b></p>
              <p className="text-[11.5px] text-muted">{words.method[emergency.method]}{emergency.voucher ? ` · ${words.voucher[emergency.voucher]}` : ''}</p>
              {emergency.voucher === 'waiting' && notes.voucher && <p className="mt-1 rounded-lg bg-forest-100 p-2">{notes.voucher.text[lang] ?? notes.voucher.text.en}</p>}
            </div>
          )}
          {priv.pathway !== 'none' && (
            <button onClick={() => go('recovery')} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-sand-100 py-2 text-sm font-semibold text-forest-800 hover:bg-sand-200">
              <Sprout size={15} /> {t.recoveryAsk}
            </button>
          )}
          {priv.recovery.length > 0 && (
            <ul className="mt-2 space-y-1 border-t border-sand-200 pt-2">
              {priv.recovery.slice(0, 3).map((g) => (
                <li key={g.id} className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="truncate">{t.recoveryGrant}: {t.purposes[g.purpose]} · {g.amount.toLocaleString()}</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_TONE[g.status]}`}>{statusLabel[g.status]}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button onClick={() => go('plan')} className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-sand-300 py-2.5 text-[12px] font-semibold text-forest-800 hover:bg-sand-100">
          <ShieldCheck size={14} /> {t.safetyPlan}
        </button>
        <p className="flex items-center justify-center gap-1.5 pb-2 text-center text-[10.5px] text-muted">
          <Lock size={11} /> {am ? 'በፍጥነት ለመውጣት ባዶ ቦታ 3 ጊዜ መታ አድርጊ' : 'Triple-tap empty space or shake to leave instantly'}
        </p>
      </div>
    </div>
  )
}
