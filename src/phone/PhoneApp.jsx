import { useCallback, useEffect, useRef, useState } from 'react'
import { CalendarDays, Loader2, NotebookPen, Repeat } from 'lucide-react'
import { api, useLive, useLiveTopics } from '../lib/api'
import { STRINGS } from '../lib/i18n'
import { useQuickExit } from '../lib/useQuickExit'
import { COVER } from './cover/strings'
import QenMark from './cover/QenMark'
import CalendarView from './cover/CalendarView'
import ConvertView from './cover/ConvertView'
import { NotesSetup, NotesLock, NotesList } from './cover/NotesViews'
import SecretHome from './SecretHome'
import HelpForm from './HelpForm'
import SafetyPlan from './SafetyPlan'
import HelpGuide from './HelpGuide'
import RecoveryForm from './RecoveryForm'

const AUTO_LOCK_MS = 3 * 60_000
const LANG_KEY = 'qen:lang' // neutral name: nothing in browser storage mentions Mewcha

// The cover is a real, working Ethiopian calendar ("Qen"). Its "Private notes" are locked with a PIN:
//   normal PIN -> her ordinary notes · danger PIN -> the same notes + a silent alert · secret PIN -> Mewcha.
// The phone never decides the mode itself: the SERVER does, from the PIN.
export default function PhoneApp() {
  const [linked, setLinked] = useState(null) // null = checking
  const [session, setSession] = useState(null) // null | 'notes' | 'private'
  const [tab, setTab] = useState('calendar')
  const [screen, setScreen] = useState('home')
  const [lang, setLang] = useState(() => { try { return localStorage.getItem(LANG_KEY) ?? 'en' } catch { return 'en' } })
  const rootRef = useRef(null)
  const t = STRINGS[lang]
  const c = COVER[lang]
  useEffect(() => { try { localStorage.setItem(LANG_KEY, lang) } catch { /* private mode */ } }, [lang])

  // Zero-trace: the browser tab and icon show only the cover app.
  useEffect(() => {
    const prev = document.title
    const icon = document.querySelector('link[rel="icon"]')
    const prevIcon = icon?.getAttribute('href')
    document.title = `${COVER.en.app} · ${COVER.en.appSub}`
    icon?.setAttribute('href', '/qen.svg')
    // Installable as "Qen" with a calendar icon, and works offline (production build only).
    const manifest = Object.assign(document.createElement('link'), { rel: 'manifest', href: '/qen.webmanifest' })
    document.head.appendChild(manifest)
    if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('/qen-sw.js', { scope: '/phone' }).catch(() => {})
    return () => { document.title = prev; manifest.remove(); if (prevIcon) icon?.setAttribute('href', prevIcon) }
  }, [])

  const checkDevice = useCallback(() => {
    api('/s/device').then(({ linked: l }) => setLinked(l)).catch(() => setLinked(false))
    setSession(null); setScreen('home')
  }, [])
  useEffect(() => {
    let alive = true
    api('/s/device').then(({ linked: l }) => alive && setLinked(l)).catch(() => alive && setLinked(false))
    return () => { alive = false }
  }, [])
  useLiveTopics(['reset'], checkDevice)

  const priv = useLive('/s/private', ['survivor', 'cases'], { enabled: session === 'private' })
  const go = (s) => setScreen(s)

  // Lock / quick exit / auto-lock: end the session ON THE SERVER, clear this tab's memory, back to the calendar.
  const lock = useCallback(() => {
    setSession(null); setScreen('home'); setTab('calendar')
    try { sessionStorage.clear() } catch { /* ignore */ }
    api('/s/logout', { method: 'POST' }).catch(() => {})
  }, [])
  useQuickExit(rootRef, lock, session === 'private')
  useEffect(() => {
    if (session !== 'private') return
    let timer = setTimeout(lock, AUTO_LOCK_MS)
    const reset = () => { clearTimeout(timer); timer = setTimeout(lock, AUTO_LOCK_MS) }
    window.addEventListener('pointerdown', reset)
    return () => { clearTimeout(timer); window.removeEventListener('pointerdown', reset) }
  }, [session, lock])

  async function login(pin) {
    try {
      const { view } = await api('/s/login', { method: 'POST', body: { pin } })
      setScreen('home')
      setSession(view === 'private' ? 'private' : 'notes')
      return { ok: true }
    } catch (e) {
      return { ok: false, error: e.status === 429 ? e.message : c.wrongPin }
    }
  }

  // Hold-for-help: press and hold the app icon for 3 seconds. Nothing visible happens.
  const hold = useRef(null)
  const startHold = () => {
    clearTimeout(hold.current)
    hold.current = setTimeout(() => { navigator.vibrate?.(35); api('/s/hold', { method: 'POST' }).catch(() => {}) }, 3000)
  }
  const cancelHold = () => clearTimeout(hold.current)

  const common = { t, lang, setLang, go, lock }
  const am = lang === 'am' ? 'am' : ''

  // The private support area takes the whole screen.
  if (session === 'private') {
    let view
    if (!priv.data) view = <Spinner />
    else if (!priv.data.safetyPlanSeen || screen === 'plan') view = <SafetyPlan {...common} seen={priv.data.safetyPlanSeen} onDone={priv.reload} onExit={lock} />
    else if (screen === 'help') view = <HelpForm {...common} onExit={lock} />
    else if (screen === 'guide') view = <HelpGuide {...common} onExit={lock} />
    else if (screen === 'recovery') view = <RecoveryForm {...common} onExit={lock} />
    else view = <SecretHome {...common} priv={priv.data} onExit={lock} />
    return <div ref={rootRef} className="h-full">{view}</div>
  }

  let body
  if (tab === 'calendar') body = <CalendarView c={c} lang={lang} />
  else if (tab === 'convert') body = <ConvertView c={c} lang={lang} />
  else if (linked === null) body = <Spinner />
  else if (!linked) body = <NotesSetup c={c} onLinked={() => setLinked(true)} />
  else if (session === 'notes') body = <NotesList c={c} onLock={lock} />
  else body = <NotesLock c={c} onPin={login} />

  return (
    <div ref={rootRef} className={`font-phone flex h-full flex-col bg-surface text-ink ${am}`}>
      <header className="flex items-center gap-2.5 px-4 pb-2 pt-3">
        <div onPointerDown={startHold} onPointerUp={cancelHold} onPointerLeave={cancelHold} onContextMenu={(e) => e.preventDefault()}
          className="cursor-default select-none touch-none" data-testid="app-logo">
          <QenMark size={34} />
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-base font-semibold">{c.app}</p>
          <p className="text-xs text-muted">{c.appSub}</p>
        </div>
        <button type="button" onClick={() => setLang(lang === 'en' ? 'am' : 'en')} className="h-10 rounded-full border border-line px-3 text-sm font-medium text-ink hover:bg-canvas">{c.lang}</button>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto">{body}</main>
      <nav className="grid grid-cols-3 border-t border-line bg-surface pb-1">
        {[['calendar', CalendarDays, c.calendar], ['convert', Repeat, c.convert], ['notes', NotebookPen, c.notes]].map(([id, Icon, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}
            className={`flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium ${tab === id ? 'text-spruce' : 'text-muted'}`}>
            <Icon size={20} strokeWidth={tab === id ? 2.25 : 1.75} />{label}
          </button>
        ))}
      </nav>
    </div>
  )
}

const Spinner = () => <div className="grid h-full place-items-center"><Loader2 className="animate-spin text-spruce" /></div>
