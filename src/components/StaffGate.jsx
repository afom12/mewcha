import { useEffect, useState } from 'react'
import { LogIn, Loader2, ShieldCheck } from 'lucide-react'
import { api } from '../lib/api'

const TITLES = {
  caseworker: { title: 'Caseworker console', user: 'hana' },
  provider: { title: 'Service provider portal', user: 'osc' },
  teller: { title: 'Partner service point', user: 'teller' },
  admin: { title: 'Programme admin', user: 'admin' },
}

// Wraps a staff portal: shows a sign-in form until the server confirms a session for this role.
export default function StaffGate({ role, children }) {
  const [me, setMe] = useState(undefined)
  const [form, setForm] = useState({ username: TITLES[role].user, password: '' })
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

  if (me === undefined) return <div className="grid h-full place-items-center paper"><Loader2 className="animate-spin text-forest-700" /></div>
  if (me) return children({ me, logout })

  return (
    <div className="paper grid h-full min-h-full place-items-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-sand-200 bg-white p-7 shadow-sm">
        <p className="font-display text-3xl text-forest-950">Mewcha</p>
        <p className="mt-1 text-sm text-muted">{TITLES[role].title}</p>
        <label className="mt-6 block text-sm font-medium">Username
          <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} autoComplete="username"
            className="mt-1 w-full rounded-lg border border-sand-300 px-3 py-2 outline-none focus:border-forest-600" />
        </label>
        <label className="mt-3 block text-sm font-medium">Password
          <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="current-password"
            className="mt-1 w-full rounded-lg border border-sand-300 px-3 py-2 outline-none focus:border-forest-600" />
        </label>
        {error && <p className="mt-3 text-sm text-danger-700">{error}</p>}
        <button disabled={busy} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-forest-800 py-2.5 font-semibold text-white hover:bg-forest-900 disabled:opacity-60">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />} Sign in
        </button>
        <p className="mt-4 flex items-center gap-1.5 text-xs text-muted"><ShieldCheck size={13} className="text-forest-700" /> Demo password: <b className="font-mono">Mewcha#2026</b></p>
      </form>
    </div>
  )
}
