import { useEffect, useState } from 'react'
import { LogIn, Loader2, ShieldCheck } from 'lucide-react'
import { api } from '../lib/api'
import { Button } from './ui'

const TITLES = {
  caseworker: {
    title: 'Caseworker console',
    user: 'hana',
    blurb: 'Live alerts, encrypted case files, grants and consent-based referrals.',
  },
  provider: {
    title: 'Partner portal',
    user: 'osc',
    blurb: 'See only what she agreed to share. Accept, start care, and close the loop.',
  },
  teller: {
    title: 'Partner service point',
    user: 'teller',
    blurb: 'A discreet code phrase at the counter. Voucher codes redeemed here.',
  },
  admin: {
    title: 'Programme admin',
    user: 'admin',
    blurb: 'Anonymous impact, verified partners, volunteers and the audit log.',
  },
}

export default function StaffGate({ role, children }) {
  const [me, setMe] = useState(undefined)
  const meta = TITLES[role]
  const [form, setForm] = useState({ username: meta.user, password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api('/auth/me', { query: { role } }).then(setMe).catch(() => setMe(null))
  }, [role])

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const u = await api('/auth/login', { method: 'POST', body: form })
      if (u.role !== role) { setError(`This account is a ${u.role}, not a ${role}.`); return }
      setMe(await api('/auth/me', { query: { role } }))
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  const logout = async () => { await api('/auth/logout', { method: 'POST', query: { role } }); setMe(null) }

  if (me === undefined) {
    return (
      <div className="grid h-full place-items-center bg-canvas">
        <Loader2 className="animate-spin text-spruce" />
      </div>
    )
  }
  if (me) return children({ me, logout })

  return (
    <div className="grid h-full min-h-full lg:grid-cols-2">
      {/* Left — brand plane */}
      <aside className="relative hidden overflow-hidden bg-spruce text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          aria-hidden
          style={{
            backgroundImage:
              'repeating-linear-gradient(32deg, transparent, transparent 22px, #fff 22px, #fff 23px)',
          }}
        />
        <div className="relative">
          <p className="text-sm text-white/60">Mewcha</p>
          <h1 className="mt-6 font-display text-5xl leading-[1.02] tracking-tight xl:text-6xl">
            {meta.title}
          </h1>
          <p className="am mt-3 text-2xl text-marigold">መውጫ</p>
          <p className="mt-6 max-w-sm text-base leading-relaxed text-white/75">
            {meta.blurb}
          </p>
        </div>
        <div className="relative space-y-4 border-t border-white/15 pt-8">
          <p className="text-sm text-white/70">A care-coordination tool for people who help women find a way out.</p>
          <p className="text-xs text-white/45">Prototype · fictional data · Biruh-Enat 2026</p>
        </div>
      </aside>

      {/* Right — form */}
      <div className="flex items-center justify-center bg-canvas px-5 py-10 sm:px-8">
        <form onSubmit={submit} className="w-full max-w-[400px]">
          <div className="lg:hidden">
            <p className="font-display text-2xl text-ink">Mewcha</p>
            <p className="mt-1 text-sm text-muted">{meta.title}</p>
          </div>
          <div className="hidden lg:block">
            <h2 className="font-display text-3xl text-ink">Sign in</h2>
            <p className="mt-1.5 text-sm text-muted">Use your staff account for this portal.</p>
          </div>

          <label className="mt-8 block text-sm font-medium text-ink">
            Username
            <input
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              autoComplete="username"
              className="mt-1.5 h-11 w-full rounded-[6px] border border-line bg-surface px-3 outline-none transition focus:border-spruce"
            />
          </label>
          <label className="mt-4 block text-sm font-medium text-ink">
            Password
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              autoComplete="current-password"
              className="mt-1.5 h-11 w-full rounded-[6px] border border-line bg-surface px-3 outline-none transition focus:border-spruce"
            />
          </label>

          {error && <p className="mt-3 text-sm text-risk-critical">{error}</p>}

          <Button disabled={busy} className="mt-6 h-11 w-full" type="submit">
            {busy ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} strokeWidth={1.75} />}
            Sign in
          </Button>

          <div className="mt-6 rounded-[10px] border border-line bg-surface px-4 py-3">
            <p className="flex items-center gap-1.5 text-xs text-muted">
              <ShieldCheck size={13} strokeWidth={1.75} className="text-spruce" />
              Demo password
            </p>
            <p className="mt-1 font-mono text-sm text-ink">Mewcha#2026</p>
            <p className="mt-1 text-xs text-muted">Suggested user: <span className="font-mono text-ink">{meta.user}</span></p>
          </div>
        </form>
      </div>
    </div>
  )
}
