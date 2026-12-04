import jwt from 'jsonwebtoken'
import { config } from './config.js'
import { one } from './db.js'
import { sha256 } from './security.js'

const cookieBase = { httpOnly: true, sameSite: 'strict', secure: config.isProd, path: '/' }

// ---- Staff (caseworker, provider, teller, admin) ----
// One cookie per role (mw_caseworker, mw_provider, ...). Each portal keeps its own session,
// and a token is only ever accepted by the routes of its own role.
const ROLES = ['caseworker', 'provider', 'teller', 'admin']
export function setStaffSession(res, user) {
  const token = jwt.sign({ uid: user.id, role: user.role }, config.jwtSecret, { expiresIn: '10h' })
  res.cookie(`mw_${user.role}`, token, { ...cookieBase, maxAge: 10 * 3600_000 })
}
export const clearStaffSession = (res, role) => ROLES.includes(role) && res.clearCookie(`mw_${role}`, cookieBase)

function readStaff(req, role) {
  try {
    const p = jwt.verify(req.cookies?.[`mw_${role}`] ?? '', config.jwtSecret)
    return p.role === role ? p : null
  } catch { return null }
}

export function requireRole(...roles) {
  return async (req, res, next) => {
    const wanted = req.query.role && roles.includes(req.query.role) ? [req.query.role] : roles
    const payload = wanted.map((r) => readStaff(req, r)).find(Boolean)
    if (!payload) {
      const other = ROLES.some((r) => readStaff(req, r))
      return res.status(other ? 403 : 401).json({ error: other ? 'Not allowed for this role' : 'Please sign in' })
    }
    const user = await one('SELECT id, role, name, username, service_id, branch FROM users WHERE id = ?', [payload.uid])
    if (!user) return res.status(401).json({ error: 'Session expired' })
    req.user = user
    next()
  }
}

// ---- Survivor ----
// A device cookie links one phone to one account (set during "Link this phone").
// The session cookie carries the PIN mode. Normal and duress produce identical responses.
export function setDeviceCookie(res, token) {
  res.cookie('mw_dev', token, { ...cookieBase, maxAge: 365 * 24 * 3600_000 })
}
export async function deviceSurvivor(req) {
  const token = req.cookies?.mw_dev
  if (!token) return null
  const d = await one('SELECT survivor_id FROM devices WHERE token_hash = ?', [sha256(token)])
  return d?.survivor_id ?? null
}

export function setSurvivorSession(res, survivorId, mode) {
  const token = jwt.sign({ sid: survivorId, m: mode }, config.jwtSecret, { expiresIn: '30m' })
  res.cookie('mw_s', token, { ...cookieBase, maxAge: 30 * 60_000 })
}
export const clearSurvivorSession = (res) => res.clearCookie('mw_s', cookieBase)

export function survivorSession({ privateOnly = false } = {}) {
  return (req, res, next) => {
    try {
      const p = jwt.verify(req.cookies?.mw_s ?? '', config.jwtSecret)
      // The private area answers "not found" unless the session came from the secret PIN.
      // A duress session therefore can never reach it, even by guessing URLs.
      if (privateOnly && p.m !== 'secret') return res.status(404).json({ error: 'Not found' })
      req.survivor = { id: p.sid, mode: p.m }
      next()
    } catch {
      res.status(401).json({ error: 'Locked' })
    }
  }
}
