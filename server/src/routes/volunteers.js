// Temporary emergency host volunteers.
//
// A host offers short-term accommodation while a caseworker arranges a referral to an established
// shelter or qualified organisation. Hosts are not caseworkers, counsellors or shelter providers.
//
// Safety by structure, not only by rule:
//  - Hosts have no login, so no session of theirs can ever reach a case or survivor endpoint.
//  - No exact address is collected. Staff arrange the in-person visit outside the platform.
//  - Only the programme lead (admin) sees applications and changes approval status.
//  - Applying never approves anyone: each step is recorded in order, and every decision is audited.
//  - Only a caseworker can link an approved host to a case (see routes/caseworker.js).
import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { all, one, run } from '../db.js'
import { requireRole } from '../auth.js'
import { audit } from '../audit.js'
import { publish } from '../events.js'

export const AREAS = ['Addis Ketema', 'Akaki Kality', 'Arada', 'Bole', 'Gullele', 'Kirkos', 'Kolfe Keranio', 'Lemi Kura', 'Lideta', 'Nifas Silk-Lafto', 'Yeka']
export const ACCOMMODATION_TYPES = ['private_room', 'separate_unit', 'shared_room']
export const AVAILABILITY = ['immediate', 'within_24h', 'by_arrangement']
const CONSENT_VERSION = 'host-v1-2026-12'

const pub = Router()
const applyLimiter = rateLimit({ windowMs: 60 * 60_000, limit: 10, standardHeaders: true, legacyHeaders: false })

const phone = z.string().regex(/^0\d{9}$/)
const reference = z.object({ name: z.string().trim().min(2).max(80), phone, relationship: z.string().trim().min(2).max(60) }).strict()

const applySchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  phone,
  area: z.enum(AREAS),
  // A neighbourhood or landmark only. Long digit runs (house or phone numbers) are refused.
  generalArea: z.string().trim().min(2).max(60).refine((s) => !/\d{3,}/.test(s)),
  accommodationType: z.enum(ACCOMMODATION_TYPES),
  privateSpace: z.boolean(),
  capacity: z.number().int().min(1).max(6),
  acceptsChildren: z.boolean(),
  availability: z.enum(AVAILABILITY),
  household: z.object({
    adults: z.number().int().min(1).max(15), children: z.number().int().min(0).max(15), adultMen: z.boolean(),
  }).strict(),
  safeguardingNote: z.string().trim().max(500).optional().default(''),
  experience: z.string().trim().max(500).optional().default(''),
  references: z.array(reference).length(2),
  agreeVerification: z.literal(true),
  agreeAccommodationCheck: z.literal(true),
  agreeTraining: z.literal(true),
  agreeProcedures: z.literal(true),
  agreeConfidentiality: z.literal(true),
  agreeNoContact: z.literal(true),
  agreeTemporary: z.literal(true),
}).refine((v) => v.references.every((r) => r.phone !== v.phone) && v.references[0].phone !== v.references[1].phone)

pub.get('/options', (req, res) => res.json({ areas: AREAS, accommodationTypes: ACCOMMODATION_TYPES, availability: AVAILABILITY }))

pub.post('/apply', applyLimiter, async (req, res) => {
  const body = applySchema.safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Please complete every required field, give two different references and confirm every commitment.' })
  const v = body.data
  if (await one('SELECT id FROM volunteers WHERE email = ? OR phone = ?', [v.email.toLowerCase(), v.phone])) {
    return res.status(409).json({ error: 'An application with this email or phone number already exists.' })
  }
  const id = `V-${String(Math.floor(1000 + Math.random() * 9000))}`
  const now = Date.now()
  // status, languages and categories are required columns of the shared table; host_status is what counts.
  await run(`INSERT INTO volunteers (id, name, email, phone, area, languages, categories, availability, experience, motivation, status, consent_version,
             created_at, updated_at, host_status, general_area, accommodation_type, private_space, capacity, accepts_children, household, safeguarding_note, host_references)
             VALUES (?,?,?,?,?, '[]', '["temporary_host"]', ?,?, '', 'applied', ?,?,?, 'pending', ?,?,?,?,?,?,?,?)`,
  [id, v.name, v.email.toLowerCase(), v.phone, v.area, v.availability, v.experience, CONSENT_VERSION, now, now,
    v.generalArea, v.accommodationType, v.privateSpace ? 1 : 0, v.capacity, v.acceptsChildren ? 1 : 0,
    JSON.stringify(v.household), v.safeguardingNote, JSON.stringify(v.references)])
  await audit('public', 'volunteer', `Temporary host application ${id} received`)
  publish('volunteers')
  res.status(201).json({ reference: id })
})

// ---------- Admin: review, verification, training, approval ----------
const adm = Router()
adm.use(requireRole('admin'))

const shape = (v) => ({
  id: v.id, name: v.name, email: v.email, phone: v.phone, area: v.area, generalArea: v.general_area,
  accommodationType: v.accommodation_type, privateSpace: !!v.private_space, capacity: v.capacity, acceptsChildren: !!v.accepts_children,
  availability: v.availability, household: JSON.parse(v.household), safeguardingNote: v.safeguarding_note, experience: v.experience,
  references: JSON.parse(v.host_references), status: v.host_status,
  verifiedBy: v.verified_by, verificationNote: v.verification_note, trainedAt: v.trained_at, decidedBy: v.decided_by,
  decisionNote: v.decision_note, createdAt: v.created_at, updatedAt: v.updated_at,
  // Only whether a placement is open: the programme lead never sees which case.
  inPlacement: !!v.open_placements,
})

// Rows without host_status are applications from the earlier skills-volunteer form: never listed or approvable as hosts.
adm.get('/', async (req, res) => {
  const hosts = await all(`SELECT v.*, (SELECT COUNT(*) FROM host_placements p WHERE p.volunteer_id = v.id AND p.status IN ('planned','active')) AS open_placements
                           FROM volunteers v WHERE v.host_status IS NOT NULL ORDER BY v.created_at DESC`)
  res.json({ volunteers: hosts.map(shape) })
})

// Allowed moves. Approval is only possible after review, verification and training, in that order.
const NEXT = {
  start_review: { from: ['pending'], to: 'under_review' },
  request_verification: { from: ['under_review'], to: 'verification_required' },
  record_verification: { from: ['verification_required'], to: 'training_required', note: true },
  approve: { from: ['training_required'], to: 'approved', note: true },
  reject: { from: ['pending', 'under_review', 'verification_required', 'training_required'], to: 'rejected', note: true },
  suspend: { from: ['approved'], to: 'suspended', note: true },
}

adm.post('/:id/action', async (req, res) => {
  const body = z.object({ action: z.enum(Object.keys(NEXT)), note: z.string().trim().max(300).optional() }).safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Unknown action' })
  const { action, note } = body.data
  const v = await one('SELECT * FROM volunteers WHERE id = ? AND host_status IS NOT NULL', [req.params.id])
  if (!v) return res.status(404).json({ error: 'Not found' })
  const step = NEXT[action]
  if (!step.from.includes(v.host_status)) return res.status(409).json({ error: `Cannot ${action.replace('_', ' ')} an application that is ${v.host_status.replace('_', ' ')}.` })
  if (step.note && !note) return res.status(400).json({ error: 'Add a short note (what was recorded and by whom, or why).' })
  if (action === 'approve' && !v.private_space) return res.status(409).json({ error: 'This accommodation is not private, so it cannot be approved for hosting.' })
  const now = Date.now()
  const extra = action === 'record_verification' ? ', verified_by = ?, verification_note = ?'
    : action === 'approve' ? ', trained_at = ?, decided_by = ?, decision_note = ?'
      : step.note ? ', decided_by = ?, decision_note = ?' : ''
  const extraArgs = action === 'record_verification' ? [req.user.name, note]
    : action === 'approve' ? [now, req.user.name, note]
      : step.note ? [req.user.name, note] : []
  // Guard on the current status, so two staff acting at once cannot skip or repeat a step.
  const done = await run(`UPDATE volunteers SET host_status = ?, updated_at = ?${extra} WHERE id = ? AND host_status = ?`, [step.to, now, ...extraArgs, v.id, v.host_status])
  if (!done.rowsAffected) return res.status(409).json({ error: 'This application just changed. Reload and try again.' })
  await audit(req.user.name, 'admin', `Host volunteer ${v.id}: ${action}${note ? ` (${note})` : ''}`)
  publish('volunteers', 'cases')
  res.json({ ok: true, status: step.to })
})

export { pub as volunteerPublicRoutes, adm as volunteerAdminRoutes }
