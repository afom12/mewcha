// Staff login + provider portal + bank branch + admin. Each block is locked to its own role.
import { Router } from 'express'
import bcrypt from 'bcryptjs'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { all, one, run, transaction } from '../db.js'
import { requireRole, setStaffSession, clearStaffSession } from '../auth.js'
import { sha256, isEncryptedBox } from '../security.js'
import { raiseAlert, event, SAFE_TIMES, SERVICE_TYPE_LABEL } from '../ops.js'
import { publish } from '../events.js'
import { audit } from '../audit.js'
import { NEED_CATEGORIES, providerFacts } from '../matching.js'
import { record, SHARED } from '../progress.js'

export const authRouter = Router()
const loginLimiter = rateLimit({ windowMs: 10 * 60_000, limit: 30, skipSuccessfulRequests: true })

authRouter.post('/login', loginLimiter, async (req, res) => {
  const body = z.object({ username: z.string().max(60), password: z.string().max(200) }).safeParse(req.body)
  const u = body.success ? await one('SELECT * FROM users WHERE username = ?', [body.data.username.trim().toLowerCase()]) : null
  // Always run bcrypt, so a wrong username and a wrong password take the same time.
  const ok = await bcrypt.compare(body.success ? body.data.password : '', u?.password_hash ?? '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvali')
  if (!u || !ok) return res.status(401).json({ error: 'Wrong username or password' })
  setStaffSession(res, u)
  await audit(u.name, u.role, 'Signed in')
  res.json({ id: u.id, name: u.name, role: u.role })
})

authRouter.post('/logout', (req, res) => { clearStaffSession(res, req.query.role); res.status(204).end() })

authRouter.get('/me', requireRole('caseworker', 'provider', 'teller', 'admin'), async (req, res) => {
  const service = req.user.service_id ? await one('SELECT name, type, area FROM services WHERE id = ?', [req.user.service_id]) : null
  res.json({ ...req.user, service })
})

// ---------- Service provider portal ----------
export const providerRouter = Router()
providerRouter.use(requireRole('provider'))

// Providers see ONLY referrals sent to their own service, and only what she consented to share.
providerRouter.get('/referrals', async (req, res) => {
  const rows = await all(`SELECT id, alias, needs, urgency, safe_time AS safeTime, summary, status, outcome_note AS outcomeNote,
                          created_at AS createdAt, updated_at AS updatedAt FROM referrals WHERE service_id = ? AND status IN ${SHARED} ORDER BY
                          CASE status WHEN 'sent' THEN 0 WHEN 'accepted' THEN 1 ELSE 2 END, created_at DESC`, [req.user.service_id])
  const service = await one('SELECT * FROM services WHERE id = ?', [req.user.service_id])
  res.json({ service: { ...service, typeLabel: SERVICE_TYPE_LABEL[service.type], facts: providerFacts(service) }, referrals: rows.map((r) => ({ ...r, needs: JSON.parse(r.needs) })) })
})

// The organisation keeps its own matching details up to date. Missing values stay unknown, never assumed.
const AREAS_OK = z.string().trim().min(2).max(40)
export const serviceDetailsSchema = z.object({
  description: z.string().trim().max(300).optional(),
  offers: z.array(z.enum(NEED_CATEGORIES)).min(1).max(7).optional(),
  coverage: z.array(AREAS_OK).max(15).nullable().optional(),
  eligibility: z.string().trim().max(200).nullable().optional(),
  acceptsChildren: z.boolean().nullable().optional(),
  languages: z.array(z.string().trim().min(2).max(30)).max(8).nullable().optional(),
  accepting: z.boolean().nullable().optional(),
}).strict()
export function serviceDetailsUpdate(d) {
  const cols = []
  const args = []
  const set = (col, v) => { cols.push(`${col} = ?`); args.push(v) }
  if (d.description !== undefined) set('description', d.description)
  if (d.offers !== undefined) set('offers', JSON.stringify(d.offers))
  if (d.coverage !== undefined) set('coverage', d.coverage && d.coverage.length ? JSON.stringify(d.coverage) : null)
  if (d.eligibility !== undefined) set('eligibility', d.eligibility || null)
  if (d.acceptsChildren !== undefined) set('accepts_children', d.acceptsChildren == null ? null : d.acceptsChildren ? 1 : 0)
  if (d.languages !== undefined) set('languages', d.languages && d.languages.length ? d.languages.join(', ') : null)
  if (d.accepting !== undefined) set('accepting', d.accepting == null ? null : d.accepting ? 1 : 0)
  return { cols, args }
}

providerRouter.patch('/service', async (req, res) => {
  const body = serviceDetailsSchema.safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Check the service details' })
  const { cols, args } = serviceDetailsUpdate(body.data)
  if (!cols.length) return res.status(400).json({ error: 'Nothing to update' })
  await run(`UPDATE services SET ${cols.join(', ')} WHERE id = ?`, [...args, req.user.service_id])
  await audit(req.user.name, 'provider', `Updated service details (${Object.keys(body.data).join(', ')})`)
  publish('services')
  res.status(204).end()
})

// A provider can only answer a referral that was sent to its own service, one step at a time.
const FROM = { accepted: ['sent'], declined: ['sent', 'accepted'], completed: ['accepted'] }

providerRouter.post('/referrals/:id', async (req, res) => {
  const body = z.object({ status: z.enum(['accepted', 'completed', 'declined']), note: z.string().trim().max(300).optional() }).safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Invalid update' })
  const { status, note } = body.data
  if (status === 'completed' && !note) return res.status(400).json({ error: 'Add a short note confirming the service was received' })
  const result = await transaction(async (tx) => {
    const ref = await tx.one(`SELECT * FROM referrals WHERE id = ? AND service_id = ? AND status IN ${SHARED}`, [req.params.id, req.user.service_id])
    if (!ref) return 404
    if (!FROM[status].includes(ref.status)) return 409
    const s = await tx.one('SELECT name, type FROM services WHERE id = ?', [ref.service_id])
    // Accepting means "willing to receive her". Only the caseworker records that she arrived.
    if (status === 'completed' && s.type === 'shelter') return 403
    const now = Date.now()
    const stamp = status === 'accepted' ? ', accepted_at = ?' : status === 'completed' ? ', completed_at = ?' : ''
    await tx.run(`UPDATE referrals SET status = ?, outcome_note = COALESCE(?, outcome_note), updated_at = ?${stamp} WHERE id = ?`,
      [status, note || null, now, ...(stamp ? [now] : []), ref.id])
    await event(tx, ref.case_id, req.user.name, `${s.name}: referral ${status}${note ? ` (“${note}”)` : ''}`)
    await record(tx, ref.case_id, `referral_${status}`, ref.id)
    return 204
  })
  if (result === 404) return res.status(404).json({ error: 'Referral not found' })
  if (result === 403) return res.status(403).json({ error: 'Her arrival is recorded by the caseworker, not by the shelter' })
  if (result === 409) return res.status(409).json({ error: 'This referral cannot move to that step' })
  await audit(req.user.name, 'provider', `Referral ${req.params.id} → ${status}`)
  publish('referrals', 'cases', 'survivor')
  res.status(204).end()
})

// ---------- Partner service point (e.g. a women's association, health centre or, later, a bank branch) ----------
export const branchRouter = Router()
branchRouter.use(requireRole('teller'))

branchRouter.get('/org-key', async (req, res) => {
  const k = await one('SELECT public_jwk FROM org_keys WHERE id = ?', ['org'])
  res.json({ publicJwk: JSON.parse(k.public_jwk) })
})

// Discreet referral after the code phrase. Details are encrypted in the teller's browser.
branchRouter.post('/referral', async (req, res) => {
  const body = z.object({
    alias: z.string().max(40).optional(), danger: z.boolean(), safeTime: z.enum(SAFE_TIMES).nullable(),
    encrypted: z.custom(isEncryptedBox),
  }).safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Invalid referral' })
  const { alias, danger, safeTime, encrypted } = body.data
  const branch = req.user.branch ?? 'service point'
  const caseId = await transaction((tx) => raiseAlert(tx, {
    name: alias ? `${alias} (service point)` : 'Walk-in (service point)', channel: 'branch', level: danger ? 'critical' : 'high', encrypted, safeTime,
    detail: danger ? `Code phrase used at ${branch}. She is in immediate danger and waiting in a private room.` : `Code phrase used at ${branch}. Requests a safe call-back.`,
  }))
  await audit(req.user.name, 'teller', `Opened discreet case ${caseId}`)
  publish('cases', 'alerts')
  res.json({ caseId })
})

const codeSchema = z.object({ code: z.string().regex(/^\d{6}$/) })
const cashLimiter = rateLimit({ windowMs: 10 * 60_000, limit: 40, skipSuccessfulRequests: true })

branchRouter.post('/cash/check', cashLimiter, async (req, res) => {
  const body = codeSchema.safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Enter the 6 digits' })
  const c = await one('SELECT amount, status, expires_at, branch FROM cash_codes WHERE code_hash = ?', [sha256(body.data.code)])
  if (!c) return res.status(404).json({ error: 'Code not found. Check the digits with the customer.' })
  if (c.status === 'paid') return res.status(409).json({ error: `Already collected at ${c.branch}.` })
  if (c.expires_at < Date.now()) return res.status(410).json({ error: 'Code expired. Ask the caseworker for a new one.' })
  res.json({ amount: c.amount, expiresAt: c.expires_at })
})

branchRouter.post('/cash/redeem', cashLimiter, async (req, res) => {
  const body = codeSchema.safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Enter the 6 digits' })
  const branch = req.user.branch ?? 'service point'
  const paid = await transaction(async (tx) => {
    const c = await tx.one(`SELECT * FROM cash_codes WHERE code_hash = ? AND status = 'active' AND expires_at > ?`, [sha256(body.data.code), Date.now()])
    if (!c) return null
    await tx.run(`UPDATE cash_codes SET status = 'paid', paid_at = ?, branch = ?, teller = ? WHERE id = ?`, [Date.now(), branch, req.user.name, c.id])
    await event(tx, c.case_id, req.user.name, `Cash collected at ${branch} (${c.amount.toLocaleString()} ETB)`)
    await record(tx, c.case_id, 'voucher_collected')
    return c
  })
  if (!paid) return res.status(409).json({ error: 'This code cannot be paid out.' })
  await audit(req.user.name, 'teller', `Paid out cash code for ${paid.case_id}`)
  publish('cases')
  res.json({ amount: paid.amount })
})

// ---------- Admin: impact (anonymous) + verified directory ----------
export const adminRouter = Router()
adminRouter.use(requireRole('admin'))

adminRouter.get('/impact', async (req, res) => {
  const cases = await all('SELECT channel, risk_level, status, created_at, first_action_at, grant_amount, payout FROM cases')
  const refs = await all(`SELECT r.status, s.type FROM referrals r JOIN services s ON s.id = r.service_id WHERE r.status IN ${SHARED}`)
  const codes = await all('SELECT status, amount FROM cash_codes')
  const fund = await one('SELECT * FROM fund WHERE id = 1')
  const recovery = await all('SELECT status, amount FROM grant_requests')
  const alerts = await one('SELECT COUNT(*) AS n FROM alerts')
  const count = (arr, key) => arr.reduce((m, x) => ({ ...m, [x[key]]: (m[x[key]] ?? 0) + 1 }), {})
  const waits = cases.filter((c) => c.first_action_at).map((c) => (c.first_action_at - c.created_at) / 60_000).sort((a, b) => a - b)
  const median = waits.length ? waits[Math.floor(waits.length / 2)] : null
  const grants = cases.filter((c) => c.grant_amount)
  res.json({
    totals: { requests: cases.length, alerts: Number(alerts.n), open: cases.filter((c) => c.status !== 'independent').length,
      training: cases.filter((c) => c.status === 'training').length, independent: cases.filter((c) => c.status === 'independent').length },
    byChannel: count(cases, 'channel'), byPriority: count(cases, 'risk_level'), byStatus: count(cases, 'status'),
    medianMinutesToFirstAction: median == null ? null : Math.round(median),
    referrals: { total: refs.length, byStatus: count(refs, 'status'), byType: count(refs.map((r) => ({ ...r, type: SERVICE_TYPE_LABEL[r.type] })), 'type'),
      completionRate: refs.length ? Math.round((refs.filter((r) => r.status === 'completed').length / refs.length) * 100) : 0 },
    grants: { count: grants.length, amount: grants.reduce((s, c) => s + c.grant_amount, 0),
      byMethod: count(grants.map((c) => ({ m: JSON.parse(c.payout ?? '{}').method ?? 'unknown' })), 'm') },
    recovery: { requested: recovery.length, approved: recovery.filter((g) => g.status === 'approved').length,
      rejected: recovery.filter((g) => g.status === 'rejected').length, pending: recovery.filter((g) => g.status === 'pending').length,
      amount: recovery.filter((g) => g.status === 'approved').reduce((n, g) => n + g.amount, 0) },
    cashCodes: { issued: codes.length, collected: codes.filter((c) => c.status === 'paid').length },
    fund,
  })
})

adminRouter.get('/services', async (req, res) => res.json(await all('SELECT * FROM services ORDER BY type, name')))

adminRouter.patch('/services/:id', async (req, res) => {
  const body = z.object({ verified: z.boolean().optional(), capacity: z.number().int().min(0).max(500).nullable().optional() }).safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Invalid update' })
  if (body.data.verified !== undefined) await run('UPDATE services SET verified = ? WHERE id = ?', [body.data.verified ? 1 : 0, req.params.id])
  if (body.data.capacity !== undefined) await run('UPDATE services SET capacity = ? WHERE id = ?', [body.data.capacity, req.params.id])
  await audit(req.user.name, 'admin', `Updated service ${req.params.id}`)
  publish('services')
  res.status(204).end()
})

// Register an organisation in the existing directory. New entries start unverified (existing verify step).
adminRouter.post('/services', async (req, res) => {
  const body = z.object({
    name: z.string().trim().min(3).max(80), type: z.enum(['one_stop', 'legal', 'psychosocial', 'health', 'shelter', 'livelihood']),
    area: z.string().trim().min(2).max(40), phone: z.string().trim().max(20).optional(), hours: z.string().trim().max(60).optional(),
    details: serviceDetailsSchema.optional(),
  }).strict().safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Name, type and area are required' })
  const d = body.data
  if (await one('SELECT id FROM services WHERE lower(name) = lower(?)', [d.name])) return res.status(409).json({ error: 'An organisation with this name is already registered' })
  const id = `svc-${d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}-${Date.now().toString(36).slice(-4)}`
  await run('INSERT INTO services (id, type, name, area, phone, hours, verified) VALUES (?,?,?,?,?,?,0)', [id, d.type, d.name, d.area, d.phone || null, d.hours || null])
  if (d.details) {
    const { cols, args } = serviceDetailsUpdate(d.details)
    if (cols.length) await run(`UPDATE services SET ${cols.join(', ')} WHERE id = ?`, [...args, id])
  }
  await audit(req.user.name, 'admin', `Registered organisation ${d.name} (unverified)`)
  publish('services')
  res.status(201).json({ id })
})

adminRouter.get('/audit', async (req, res) => res.json(await all('SELECT * FROM audit ORDER BY id DESC LIMIT 120')))
