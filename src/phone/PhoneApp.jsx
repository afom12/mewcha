import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { api, useLive, useLiveTopics } from '../lib/api'
import { STRINGS } from '../lib/i18n'
import { useQuickExit } from '../lib/useQuickExit'
import LinkPhone from './LinkPhone'
import LockScreen from './LockScreen'
import NormalHome from './NormalHome'
import PublicGoals from './PublicGoals'
import SecretHome from './SecretHome'
import HelpForm from './HelpForm'
import SafetyPlan from './SafetyPlan'
import HelpGuide from './HelpGuide'
import RecoveryForm from './RecoveryForm'

const AUTO_LOCK_MS = 3 * 60_000

// The phone never decides on its own which mode it is in: the SERVER does, from the PIN.
// Normal and danger PIN return the same "bank" view, so the screen can never give it away.
export default function PhoneApp() {
  const [phase, setPhase] = useState('loading') // loading | link | locked | bank | private
  const [screen, setScreen] = useState('home')
  const [lang, setLang] = useState(() => localStorage.getItem('mewcha:lang') ?? 'en')
  const rootRef = useRef(null)
  const t = STRINGS[lang]
  useEffect(() => { localStorage.setItem('mewcha:lang', lang) }, [lang])

  // Is this phone linked to an account? Checked on start and again after a demo reset.
  const checkDevice = useCallback(() => {
    api('/s/device')
      .then(({ linked }) => { setPhase(linked ? 'locked' : 'link'); setScreen('home') })
      .catch(() => setPhase('link'))
  }, [])
  useEffect(() => {
    let alive = true
    api('/s/device').then(({ linked }) => alive && setPhase(linked ? 'locked' : 'link')).catch(() => alive && setPhase('link'))
    return () => { alive = false }
  }, [])
  useLiveTopics(['reset'], checkDevice)

  const inBank = phase === 'bank' || phase === 'private'
  const bank = useLive('/s/bank', ['survivor'], { enabled: inBank })
  const priv = useLive('/s/private', ['survivor', 'cases'], { enabled: phase === 'private' })

  const go = (s) => setScreen(s)
  const lock = async () => { await api('/s/logout', { method: 'POST' }).catch(() => {}); setPhase('locked'); setScreen('home') }

  // Quick exit and auto-lock also downgrade the session ON THE SERVER.
  const quickExit = useCallback(() => {
    setPhase('bank'); setScreen('home')
    api('/s/leave-private', { method: 'POST' }).catch(() => {})
  }, [])
  useQuickExit(rootRef, quickExit, phase === 'private')
  useEffect(() => {
    if (phase !== 'private') return
    let timer = setTimeout(quickExit, AUTO_LOCK_MS)
    const reset = () => { clearTimeout(timer); timer = setTimeout(quickExit, AUTO_LOCK_MS) }
    window.addEventListener('pointerdown', reset)
    return () => { clearTimeout(timer); window.removeEventListener('pointerdown', reset) }
  }, [phase, quickExit])

  async function login(pin) {
    try {
      const { view } = await api('/s/login', { method: 'POST', body: { pin } })
      setScreen('home')
      setPhase(view === 'private' ? 'private' : 'bank')
      return { ok: true }
    } catch (e) {
      return { ok: false, error: e.status === 429 ? e.message : t.wrongPin }
    }
  }
  const holdForHelp = () => api('/s/hold', { method: 'POST' }).catch(() => {})

  const common = { t, lang, setLang, go, lock }
  let view
  if (phase === 'loading') view = <div className="grid h-full place-items-center bg-forest-900"><Loader2 className="animate-spin text-gold-500" /></div>
  else if (phase === 'link') view = <LinkPhone {...common} onLinked={() => setPhase('locked')} />
  else if (phase === 'locked') view = <LockScreen {...common} onPin={login} onHoldForHelp={holdForHelp} />
  else if (phase === 'private') {
    if (!priv.data || !bank.data) view = <Spinner />
    else if (!priv.data.safetyPlanSeen || screen === 'plan') view = <SafetyPlan {...common} seen={priv.data.safetyPlanSeen} onDone={priv.reload} onExit={quickExit} />
    else if (screen === 'help') view = <HelpForm {...common} onExit={quickExit} />
    else if (screen === 'guide') view = <HelpGuide {...common} onExit={quickExit} />
    else if (screen === 'recovery') view = <RecoveryForm {...common} onExit={quickExit} />
    else view = <SecretHome {...common} priv={priv.data} onExit={quickExit} />
  } else {
    if (!bank.data) view = <Spinner />
    else view = screen === 'goals' ? <PublicGoals {...common} bank={bank.data} /> : <NormalHome {...common} bank={bank.data} />
  }

  return <div ref={rootRef} className="h-full">{view}</div>
}

const Spinner = () => <div className="grid h-full place-items-center bg-sand-50"><Loader2 className="animate-spin text-forest-700" /></div>
