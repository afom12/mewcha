// Mewcha Community Support Network (volunteers).
//
// Safety by structure, not only by rule:
//  - Volunteer tables have NO link to survivors, cases, referrals or shelters. There is nothing to leak.
//  - Volunteers have no login in this prototype, so no session can ever reach a survivor endpoint.
//  - A volunteer is matched to an ORGANISATION's opportunity, never to a survivor. The organisation runs
//    the session at its own place, with its own safeguarding.
//  - Approval needs every step in order: review -> verified (in person, by a partner) -> trained
//    (safeguarding module + confidentiality agreement) -> approved. Every decision is audited.
import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { all, one, run } from '../db.js'
import { requireRole } from '../auth.js'
import { randomId } from '../security.js'
import { audit } from '../audit.js'
import { publish } from '../events.js'

export const CATEGORIES = ['translator', 'digital_literacy', 'career_mentor', 'skills_trainer', 'job_readiness', 'awareness', 'admin_support']
export const LANGUAGES = ['am', 'om', 'ti', 'en', 'so']
export const AREAS = ['Addis Ketema', 'Akaki Kality', 'Arada', 'Bole', 'Gullele', 'Kirkos', 'Kolfe Keranio', 'Lemi Kura', 'Lideta', 'Nifas Silk-Lafto', 'Yeka', 'Outside Addis Ababa']
const CONSENT_VERSION = 'v1-2026-12'

const pub = Router()
const applyLimiter = rateLimit({ windowMs: 60 * 60_000, limit: 10, standardHeaders: true, legacyHeaders: false })

const applySchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  phone: z.string().regex(/^0\d{9}$/),
  area: z.enum(AREAS),
  languages: z.array(z.enum(LANGUAGES)).min(1).max(5),
  categories: z.array(z.enum(CATEGORIES)).min(1).max(7),
  availability: z.enum(['weekday_day', 'weekday_evening', 'weekend', 'flexible']),
  experience: z.string().trim().min(10).max(800),
  motivation: z.string().trim().max(600).optional().default(''),
  agreeVerification: z.literal(true),
  agreeConfidentiality: z.literal(true),
  agreeSafeguarding: z.literal(true),
})

pub.get('/options', (req, res) => res.json({ categories: CATEGORIES, languages: LANGUAGES, areas: AREAS }))

pub.post('/apply', applyLimiter, async (req, res) => {
  const body = applySchema.safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Please complete every required field and confirm the three commitments.' })
  const v = body.data
  if (await one('SELECT id FROM volunteers WHERE email = ? OR phone = ?', [v.email.toLowerCase(), v.phone])) {
    return res.status(409).json({ error: 'An application with this email or phone number already exists.' })
  }
  const id = `V-${String(Math.floor(1000 + Math.random() * 9000))}`
  const now = Date.now()
  await run(`INSERT INTO volunteers (id, name, email, phone, area, languages, categories, availability, experience, motivation,
             status, consent_version, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?, 'applied', ?, ?, ?)`,
  [id, v.name, v.email.toLowerCase(), v.phone, v.area, JSON.stringify(v.languages), JSON.stringify(v.categories), v.availability,
    v.experience, v.motivation, CONSENT_VERSION, now, now])
  await audit('public', 'volunteer', `Volunteer application ${id} received`)
  publish('volunteers')
  res.status(201).json({ reference: id })
})

// ---------- Admin: review, verify, train, approve ----------
const adm = Router()
adm.use(requireRole('admin'))

const shape = (v) => ({
  id: v.id, name: v.name, email: v.email, phone: v.phone, area: v.area, languages: JSON.parse(v.languages), categories: JSON.parse(v.categories),
  availability: v.availability, experience: v.experience, motivation: v.motivation, status: v.status,
  verifiedBy: v.verified_by, verificationNote: v.verification_note, trainedAt: v.trained_at, decidedBy: v.decided_by,
  decisionNote: v.decision_note, createdAt: v.created_at, updatedAt: v.updated_at,
})

adm.get('/', async (req, res) => {
  const vols = await all('SELECT * FROM volunteers ORDER BY created_at DESC')
  const opps = await all('SELECT * FROM opportunities ORDER BY created_at DESC')
  const asg = await all('SELECT a.*, v.name AS volunteer FROM volunteer_assignments a JOIN volunteers v ON v.id = a.volunteer_id')
  res.json({
    volunteers: vols.map(shape),
    opportunities: opps.map((o) => ({ ...o, assigned: asg.filter((a) => a.opportunity_id === o.id).map((a) => ({ id: a.id, volunteerId: a.volunteer_id, volunteer: a.volunteer })) })),
  })
})

// Allowed moves. Approval is only possible after verification AND training.
const NEXT = {
  review: { from: ['applied'], to: 'under_review' },
  verify: { from: ['under_review'], to: 'verified' },
  train: { from: ['verified'], to: 'trained' },
  approve: { from: ['trained'], to: 'approved' },
  reject: { from: ['applied', 'under_review', 'verified', 'trained'], to: 'rejected' },
  suspend: { from: ['approved'], to: 'suspended' },
}

adm.post('/:id/action', async (req, res) => {
  const body = z.object({ action: z.enum(Object.keys(NEXT)), note: z.string().trim().max(300).optional() }).safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Unknown action' })
  const { action, note } = body.data
  const v = await one('SELECT * FROM volunteers WHERE id = ?', [req.params.id])
  if (!v) return res.status(404).json({ error: 'Not found' })
  const step = NEXT[action]
  if (!step.from.includes(v.status)) return res.status(409).json({ error: `Cannot ${action} an application that is ${v.status.replace('_', ' ')}.` })
  if (['verify', 'reject', 'suspend'].includes(action) && !note) return res.status(400).json({ error: 'Add a short note (who verified, or why).' })
  const now = Date.now()
  const extra = action === 'verify' ? ', verified_by = ?, verification_note = ?' : action === 'train' ? ', trained_at = ?' : ', decided_by = ?, decision_note = ?'
  const extraArgs = action === 'verify' ? [req.user.name, note] : action === 'train' ? [now] : [req.user.name, note ?? null]
  await run(`UPDATE volunteers SET status = ?, updated_at = ?${extra} WHERE id = ?`, [step.to, now, ...extraArgs, v.id])
  if (action === 'suspend') await run(`UPDATE volunteer_assignments SET status = 'ended' WHERE volunteer_id = ?`, [v.id])
  await audit(req.user.name, 'admin', `Volunteer ${v.id}: ${action}${note ? ` (${note})` : ''}`)
  publish('volunteers')
  res.json({ ok: true, status: step.to })
})

adm.post('/opportunities', async (req, res) => {
  const body = z.object({
    org: z.string().trim().min(2).max(80), title: z.string().trim().min(3).max(100), category: z.enum(CATEGORIES),
    area: z.enum(AREAS), schedule: z.string().trim().min(2).max(80), slots: z.number().int().min(1).max(50),
    contactLevel: z.enum(['no_contact', 'supervised_group']),
  }).safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Check the opportunity details' })
  const o = body.data
  await run('INSERT INTO opportunities VALUES (?,?,?,?,?,?,?,?,?,?)', [randomId('O-'), o.org, o.title, o.category, o.area, o.schedule, o.slots, o.contactLevel, 'open', Date.now()])
  await audit(req.user.name, 'admin', `Opportunity created: ${o.title}`)
  publish('volunteers')
  res.status(201).json({ ok: true })
})

adm.post('/opportunities/:id/assign', async (req, res) => {
  const volunteerId = z.string().safeParse(req.body?.volunteerId)
  const o = await one('SELECT * FROM opportunities WHERE id = ?', [req.params.id])
  const v = volunteerId.success ? await one('SELECT * FROM volunteers WHERE id = ?', [volunteerId.data]) : null
  if (!o || !v) return res.status(404).json({ error: 'Not found' })
  if (v.status !== 'approved') return res.status(409).json({ error: 'Only approved volunteers can be assigned.' })
  const taken = await all(`SELECT * FROM volunteer_assignments WHERE opportunity_id = ? AND status = 'active'`, [o.id])
  if (taken.some((a) => a.volunteer_id === v.id)) return res.status(409).json({ error: 'Already assigned.' })
  if (taken.length >= o.slots) return res.status(409).json({ error: 'No places left on this opportunity.' })
  await run('INSERT INTO volunteer_assignments VALUES (?,?,?,?,?,?)', [randomId('A-'), o.id, v.id, 'active', req.user.name, Date.now()])
  await audit(req.user.name, 'admin', `Volunteer ${v.id} assigned to ${o.title} (${o.org})`)
  publish('volunteers')
  res.json({ ok: true })
})

export { pub as volunteerPublicRoutes, adm as volunteerAdminRoutes }
