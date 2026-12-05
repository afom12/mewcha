import { Router } from 'express'
import bcrypt from 'bcryptjs'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { all, one, run, transaction } from '../db.js'
import { randomId, randomToken, sha256, isEncryptedBox } from '../security.js'
import {
  setDeviceCookie, deviceSurvivor, setSurvivorSession, clearSurvivorSession, survivorSession,
} from '../auth.js'
import { raiseAlert, openCaseFor, pathwayFor, event, message, parseMessage, LEVELS, SAFE_TIMES, WHEN, RECOVERY_PURPOSES, RECOVERY_AMOUNTS } from '../ops.js'
import { publish } from '../events.js'
import { audit } from '../audit.js'
import { guide } from '../ai.js'
import { record, survivorProgress } from '../progress.js'

const r = Router()
// Only FAILED attempts count, so normal use (many correct logins) is never blocked.
const pinLimiter = rateLimit({ windowMs: 5 * 60_000, limit: 20, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false })
const pinSchema = z.string().regex(/^\d{4,6}$/)

// Check all three PINs every time, so timing never reveals which PIN was used.
export async function identifyPin(survivor, pin) {
  const [n, s, d] = await Promise.all([
    bcrypt.compare(pin, survivor.pin_normal), bcrypt.compare(pin, survivor.pin_secret), bcrypt.compare(pin, survivor.pin_duress),
  ])
  return s ? 'secret' : d ? 'duress' : n ? 'normal' : null
}

async function failAttempt(id) {
  const s = await one('SELECT failed_attempts FROM survivors WHERE id = ?', [id])
  const n = (s?.failed_attempts ?? 0) + 1
  await run('UPDATE survivors SET failed_attempts = ?, locked_until = ? WHERE id = ?', [n >= 5 ? 0 : n, n >= 5 ? Date.now() + 5 * 60_000 : null, id])
}

r.get('/device', async (req, res) => {
  res.json({ linked: !!(await deviceSurvivor(req)) })
})

// "Link this phone": done once, by the woman, with her normal PIN.
r.post('/link', pinLimiter, async (req, res) => {
  const body = z.object({ phone: z.string().regex(/^0\d{9}$/), pin: pinSchema }).safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Check the phone number and PIN' })
  const s = await one('SELECT * FROM survivors WHERE phone = ?', [body.data.phone])
  const mode = s && (await identifyPin(s, body.data.pin))
  if (!s || !['normal', 'secret'].includes(mode)) return res.status(401).json({ error: 'Phone number or PIN is not correct' })
  const token = randomToken()
  await run('INSERT INTO devices VALUES (?,?,?)', [sha256(token), s.id, Date.now()])
  setDeviceCookie(res, token)
  res.json({ ok: true })
})

r.post('/login', pinLimiter, async (req, res) => {
  const sid = await deviceSurvivor(req)
  if (!sid) return res.status(401).json({ error: 'This phone is not linked' })
  const pin = pinSchema.safeParse(req.body?.pin)
  const s = await one('SELECT * FROM survivors WHERE id = ?', [sid])
  if (s.locked_until && s.locked_until > Date.now()) return res.status(429).json({ error: 'Too many attempts. Try again in a few minutes.' })
  const mode = pin.success ? await identifyPin(s, pin.data) : null
  if (!mode) { await failAttempt(s.id); return res.status(401).json({ error: 'Incorrect PIN' }) }
  await run('UPDATE survivors SET failed_attempts = 0, locked_until = NULL WHERE id = ?', [s.id])

  if (mode === 'duress') {
    await transaction((tx) => raiseAlert(tx, {
      survivorId: s.id, name: s.name, channel: 'duress',
      detail: 'Danger PIN used on the mobile app. She may be with the abuser now. Do not call; follow the safety plan.',
    }))
    await audit('system', 'system', `Silent duress alert for survivor ${s.id}`)
    publish('cases', 'alerts')
  }
  setSurvivorSession(res, s.id, mode)
  // Normal and duress return exactly the same response.
  res.json({ ok: true, view: mode === 'secret' ? 'private' : 'notes' })
})

// Hold-for-help on the PIN screen. Always answers the same way.
r.post('/hold', async (req, res) => {
  const sid = await deviceSurvivor(req)
  if (sid) {
    const s = await one('SELECT name FROM survivors WHERE id = ?', [sid])
    await transaction((tx) => raiseAlert(tx, {
      survivorId: sid, name: s.name, channel: 'hold',
      detail: 'Hold-for-help used on the app icon (no PIN typed). She may be too frightened to remember her PIN. Do not call.',
    }))
    publish('cases', 'alerts')
  }
  res.status(204).end()
})

// Quick exit / auto-lock: the session is downgraded on the server too.
r.post('/leave-private', survivorSession(), (req, res) => {
  setSurvivorSession(res, req.survivor.id, req.survivor.mode === 'secret' ? 'normal' : req.survivor.mode)
  res.status(204).end()
})

r.post('/logout', (req, res) => { clearSurvivorSession(res); res.status(204).end() })

// The cover app's private notes. Same for every PIN mode, so the danger PIN shows exactly what the normal PIN shows.
r.get('/notes', survivorSession(), async (req, res) => {
  res.json({ notes: await all('SELECT id, text, ts FROM notes WHERE survivor_id = ? ORDER BY ts DESC LIMIT 50', [req.survivor.id]) })
})
r.post('/notes', survivorSession(), async (req, res) => {
  const text = z.string().trim().min(1).max(300).safeParse(req.body?.text)
  if (!text.success) return res.status(400).json({ error: 'Write a short note' })
  await run('INSERT INTO notes VALUES (?,?,?,?)', [randomId('n'), req.survivor.id, text.data, Date.now()])
  res.status(201).json({ ok: true })
})
r.delete('/notes/:id', survivorSession(), async (req, res) => {
  await run('DELETE FROM notes WHERE id = ? AND survivor_id = ?', [req.params.id, req.survivor.id])
  res.status(204).end()
})

// ---------- Private area (secret PIN only) ----------
const priv = survivorSession({ privateOnly: true })

r.get('/private', priv, async (req, res) => {
  const id = req.survivor.id
  const s = await one('SELECT wallet_balance, safety_plan_seen FROM survivors WHERE id = ?', [id])
  const entries = await all('SELECT id, kind, amount, label, ts FROM wallet_entries WHERE survivor_id = ? ORDER BY ts DESC LIMIT 8', [id])
  const recovery = await all('SELECT id, purpose, amount, status, created_at AS createdAt FROM grant_requests WHERE survivor_id = ? ORDER BY created_at DESC LIMIT 5', [id])
  const messages = await all('SELECT id, text, ts FROM messages WHERE survivor_id = ? ORDER BY ts DESC LIMIT 8', [id])
  const c = await one('SELECT status FROM cases WHERE survivor_id = ? ORDER BY created_at DESC LIMIT 1', [id])
  res.json({
    wallet: { balance: s.wallet_balance, entries },
    recovery,
    messages: messages.map((m) => ({ ...m, text: parseMessage(m.text) })),
    pathway: c ? pathwayFor(c.status) : 'none',
    progress: await survivorProgress({ all, one }, id),
    safetyPlanSeen: !!s.safety_plan_seen,
  })
})

// Recovery support (rent, school costs, a small business...). A caseworker approves or rejects it.
r.post('/recovery', priv, async (req, res) => {
  const body = z.object({
    purpose: z.enum(Object.keys(RECOVERY_PURPOSES)),
    amount: z.number().int().refine((n) => RECOVERY_AMOUNTS.includes(n)),
    note: z.string().max(300).optional(),
  }).safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Choose a purpose and an amount' })
  try {
    await transaction(async (tx) => {
      const c = await openCaseFor(tx, req.survivor.id)
      if (!c) throw new Error('Please ask for help first, so a helper can review your request.')
      const pending = await tx.one(`SELECT id FROM grant_requests WHERE case_id = ? AND status = 'pending'`, [c.id])
      if (pending) throw new Error('You already have a request waiting for review.')
      await tx.run('INSERT INTO grant_requests (id, case_id, survivor_id, purpose, amount, note, created_at) VALUES (?,?,?,?,?,?,?)',
        [randomId('G-'), c.id, req.survivor.id, body.data.purpose, body.data.amount, body.data.note ?? null, Date.now()])
      await event(tx, c.id, 'system', `Recovery support requested: ${body.data.amount.toLocaleString()} ETB for ${RECOVERY_PURPOSES[body.data.purpose][0]}`)
      await record(tx, c.id, 'recovery_requested')
      await message(tx, req.survivor.id, 'Your recovery support request was received. Your helper will review it.', 'የማገገሚያ ድጋፍ ጥያቄሽ ደርሷል። ረዳትሽ ይገመግመዋል።')
    })
    publish('cases', 'survivor')
    res.status(204).end()
  } catch (e) {
    res.status(400).json({ error: e.message })
  }
})

const helpSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  risk: z.object({ level: z.enum(LEVELS), score: z.number().int().min(0).max(50), max: z.number().int().min(0).max(50) }),
  safeTime: z.enum(SAFE_TIMES),
  encrypted: z.custom(isEncryptedBox, 'encrypted payload required'),
})

// Answers arrive already encrypted on her phone. The server stores ciphertext and the risk level only.
r.post('/help', priv, async (req, res) => {
  const body = helpSchema.safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Full name is required' })
  const { fullName, risk, safeTime, encrypted } = body.data
  const caseId = await transaction(async (tx) => {
    await tx.run('UPDATE survivors SET name = ? WHERE id = ?', [fullName, req.survivor.id])
    const existing = await openCaseFor(tx, req.survivor.id)
    const now = Date.now()
    let id
    if (existing) {
      id = existing.id
      await tx.run(`UPDATE cases SET display_name = ?, risk_level = CASE WHEN risk_level = 'critical' THEN 'critical' ELSE ? END,
                    risk_score = ?, risk_max = ?, safe_time = ?, encrypted = ?, updated_at = ? WHERE id = ?`,
      [fullName, risk.level, risk.score, risk.max, safeTime, JSON.stringify(encrypted), now, id])
      await event(tx, id, 'system', `Help request updated via APP (priority: ${risk.level})`)
    } else {
      id = randomId('M-')
      await tx.run(`INSERT INTO cases (id, survivor_id, display_name, channel, risk_level, risk_score, risk_max, safe_time, encrypted, status, created_at, updated_at)
                    VALUES (?,?,?,?,?,?,?,?,?, 'new', ?, ?)`, [id, req.survivor.id, fullName, 'app', risk.level, risk.score, risk.max, safeTime, JSON.stringify(encrypted), now, now])
      await event(tx, id, 'system', `Help request received via APP (priority: ${risk.level})`)
    }
    const [en, am] = WHEN[safeTime]
    await message(tx, req.survivor.id,
      `Request received. A helper will call ${en} and begin with: "Hello, this is about your savings goal."`,
      `ጥያቄሽ ደርሷል። ረዳትሽ ${am} ይደውላል፤ "ሰላም፣ ስለ ቁጠባ ግብዎ ነው የደወልኩት" ብሎ ይጀምራል።`)
    return id
  })
  await audit('system', 'system', `Help request stored for case ${caseId} (encrypted)`)
  publish('cases', 'survivor')
  res.json({ ok: true })
})

// Her answer to a referral. Only referrals on HER OWN case exist for this route.
const DECISIONS = {
  consent: { from: ['proposed'], to: 'sent', kind: 'referral_consented', text: 'She agreed to the referral in her private area; sent' },
  decline: { from: ['proposed'], to: 'consent_declined', kind: 'referral_declined_by_you', text: 'She did not agree to the proposed referral' },
  withdraw: { from: ['sent', 'accepted'], to: 'withdrawn', kind: 'referral_withdrawn', text: 'She withdrew her consent; tell the provider' },
}
r.post('/referrals/:id', priv, async (req, res) => {
  const decision = z.enum(Object.keys(DECISIONS)).safeParse(req.body?.decision)
  if (!decision.success) return res.status(400).json({ error: 'Choose an answer' })
  const d = DECISIONS[decision.data]
  const result = await transaction(async (tx) => {
    const ref = await tx.one(`SELECT r.*, c.status AS case_status, c.safe_time AS case_safe_time, s.verified FROM referrals r
                              JOIN cases c ON c.id = r.case_id JOIN services s ON s.id = r.service_id
                              WHERE r.id = ? AND c.survivor_id = ?`, [req.params.id, req.survivor.id])
    if (!ref) return 404
    if (!d.from.includes(ref.status) || (decision.data === 'consent' && (ref.case_status === 'independent' || !ref.verified))) return 409
    const now = Date.now()
    if (decision.data === 'consent') {
      await tx.run(`UPDATE referrals SET status = ?, updated_at = ?, consent_at = ?, consent_channel = 'app', sent_at = ?, safe_time = ? WHERE id = ?`,
        [d.to, now, now, now, ref.case_safe_time, ref.id])
    } else {
      await tx.run('UPDATE referrals SET status = ?, updated_at = ? WHERE id = ?', [d.to, now, ref.id])
    }
    await event(tx, ref.case_id, 'survivor', d.text)
    // The provider can no longer see it, so a person must tell them: put it in the caseworker's queue.
    if (decision.data === 'withdraw') await tx.run(`INSERT INTO survivor_requests (id, case_id, kind, created_at) VALUES (?,?,'withdrawal',?)`, [randomId('Q-'), ref.case_id, now])
    await record(tx, ref.case_id, d.kind, ref.id)
    return 204
  })
  if (result === 404) return res.status(404).json({ error: 'Not found' })
  if (result === 409) return res.status(409).json({ error: 'This can no longer be changed. Ask your helper.' })
  await audit('system', 'system', `Survivor ${decision.data} recorded for referral ${req.params.id}`)
  publish('cases', 'referrals', 'survivor')
  res.status(204).end()
})

// "Update me" / "I need help sooner": goes to the caseworker on her existing case. Never creates a case.
r.post('/requests', priv, rateLimit({ windowMs: 10 * 60_000, limit: 20 }), async (req, res) => {
  const kind = z.enum(['update', 'sooner']).safeParse(req.body?.kind)
  if (!kind.success) return res.status(400).json({ error: 'Choose one' })
  const found = await transaction(async (tx) => {
    const c = await openCaseFor(tx, req.survivor.id)
    if (!c) return false
    const waiting = await tx.one(`SELECT id, kind FROM survivor_requests WHERE case_id = ? AND seen_at IS NULL AND kind != 'withdrawal'`, [c.id])
    // One waiting request per case; "sooner" upgrades an earlier "update".
    if (waiting && (waiting.kind === 'sooner' || kind.data === 'update')) return true
    if (waiting) await tx.run(`UPDATE survivor_requests SET kind = 'sooner' WHERE id = ?`, [waiting.id])
    else await tx.run('INSERT INTO survivor_requests (id, case_id, kind, created_at) VALUES (?,?,?,?)', [randomId('Q-'), c.id, kind.data, Date.now()])
    const text = kind.data === 'sooner' ? 'She says she needs help sooner' : 'She asked for an update'
    await event(tx, c.id, 'survivor', text)
    await record(tx, c.id, kind.data === 'sooner' ? 'help_sooner' : 'update_requested')
    return true
  })
  if (!found) return res.status(409).json({ error: 'There is no open request. Use "I need help" first.' })
  publish('cases', 'survivor')
  res.status(204).end()
})

r.post('/safety-plan-seen', priv, async (req, res) => {
  await run('UPDATE survivors SET safety_plan_seen = 1 WHERE id = ?', [req.survivor.id])
  publish('survivor')
  res.status(204).end()
})

// AI help guide. The question is NOT stored anywhere.
r.post('/guide', priv, rateLimit({ windowMs: 60_000, limit: 15 }), async (req, res) => {
  const body = z.object({ question: z.string().min(2).max(500), lang: z.enum(['en', 'am']) }).safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Please type a question' })
  const services = await all('SELECT * FROM services WHERE verified = 1')
  res.json(await guide(body.data.question, body.data.lang, services))
})

export default r
