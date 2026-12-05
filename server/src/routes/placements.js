// Temporary host placements, coordinated by a caseworker inside the case. Mounted under /api/cw,
// so the caseworker-role guard of that router applies. Nothing here is automatic: a person chooses
// the host, records the survivor's agreement, reviews the placement and records the transition.
import { Router } from 'express'
import { z } from 'zod'
import { all, transaction } from '../db.js'
import { randomId } from '../security.js'
import { event, touchFirstAction } from '../ops.js'
import { publish } from '../events.js'
import { audit } from '../audit.js'

const r = Router()
const DAY = 24 * 3600_000
export const OPEN = ['planned', 'active']

// Approved hosts only, without name, contact details, references or any address.
r.get('/hosts', async (req, res) => {
  const rows = await all(`SELECT v.id, v.area, v.general_area, v.accommodation_type, v.capacity, v.accepts_children, v.availability, v.household,
                          EXISTS (SELECT 1 FROM host_placements p WHERE p.volunteer_id = v.id AND p.status IN ('planned','active')) AS busy
                          FROM volunteers v WHERE v.host_status = 'approved' ORDER BY busy, v.area`)
  res.json(rows.map((h) => ({
    id: h.id, area: h.area, generalArea: h.general_area, accommodationType: h.accommodation_type, capacity: h.capacity,
    acceptsChildren: !!h.accepts_children, availability: h.availability, adultMenInHome: !!JSON.parse(h.household).adultMen, free: !h.busy,
  })))
})

// For the case view. The host's name and phone are returned only while the placement is open.
export async function placementsFor(caseId) {
  const rows = await all(`SELECT p.*, v.name, v.phone, v.area, v.accommodation_type, v.host_status
                          FROM host_placements p JOIN volunteers v ON v.id = p.volunteer_id WHERE p.case_id = ? ORDER BY p.created_at DESC`, [caseId])
  return rows.map((p) => ({
    id: p.id, hostId: p.volunteer_id, status: p.status, area: p.area, accommodationType: p.accommodation_type, people: p.people,
    suitabilityNote: p.suitability_note, transitionPlan: p.transition_plan, reviewAt: p.review_at, lastNote: p.last_note,
    createdBy: p.created_by, createdAt: p.created_at,
    hostSuspended: p.host_status !== 'approved',
    contact: OPEN.includes(p.status) ? { name: p.name, phone: p.phone } : null,
  }))
}

const createSchema = z.object({
  hostId: z.string().max(20),
  survivorAgreed: z.literal(true),
  people: z.number().int().min(1).max(6),
  withChildren: z.boolean(),
  suitabilityNote: z.string().trim().min(10).max(400),
  transitionPlan: z.string().trim().min(10).max(400),
  reviewInDays: z.number().int().min(1).max(14),
}).strict()

r.post('/cases/:id/placements', async (req, res) => {
  const body = createSchema.safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Her agreement, a suitability note, a transition plan and a review date within 14 days are required.' })
  const d = body.data
  try {
    const id = await transaction(async (tx) => {
      const c = await tx.one('SELECT * FROM cases WHERE id = ?', [req.params.id])
      if (!c) throw new Error('Unknown case')
      if (c.status === 'independent') throw new Error('This case is closed')
      if (c.shelter_service_id) throw new Error('She already has a safe house, so a temporary host is not needed')
      const h = await tx.one(`SELECT * FROM volunteers WHERE id = ? AND host_status = 'approved'`, [d.hostId])
      if (!h) throw new Error('Only approved host volunteers can be considered')
      if (d.people > h.capacity) throw new Error(`This host can take ${h.capacity} at most`)
      if (d.withChildren && !h.accepts_children) throw new Error('This host cannot take children')
      if (await tx.one(`SELECT id FROM host_placements WHERE case_id = ? AND status IN ('planned','active')`, [c.id])) throw new Error('This case already has an open placement')
      if (await tx.one(`SELECT id FROM host_placements WHERE volunteer_id = ? AND status IN ('planned','active')`, [h.id])) throw new Error('This host already has an open placement')
      const pid = randomId('P-')
      const now = Date.now()
      await tx.run(`INSERT INTO host_placements (id, case_id, volunteer_id, status, people, suitability_note, transition_plan, review_at,
                    consent_at, created_by, created_at, updated_at) VALUES (?,?,?, 'planned', ?,?,?,?,?,?,?,?)`,
      [pid, c.id, h.id, d.people, d.suitabilityNote, d.transitionPlan, now + d.reviewInDays * DAY, now, req.user.name, now, now])
      await touchFirstAction(tx, c.id)
      await event(tx, c.id, req.user.name, 'Temporary host placement planned with her agreement')
      return pid
    })
    await audit(req.user.name, 'caseworker', `Planned a temporary placement for ${req.params.id}`)
    publish('cases', 'volunteers')
    res.status(201).json({ id })
  } catch (e) {
    res.status(400).json({ error: e.message })
  }
})

const updateSchema = z.object({
  action: z.enum(['start', 'review', 'transition', 'end']),
  note: z.string().trim().min(5).max(300),
  reviewInDays: z.number().int().min(1).max(14).optional(),
}).strict()
const FROM = { start: ['planned'], review: OPEN, transition: ['active'], end: OPEN }
const TO = { start: 'active', transition: 'transitioned', end: 'ended' }

r.post('/cases/:id/placements/:pid', async (req, res) => {
  const body = updateSchema.safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Add a short note for this step' })
  const { action, note, reviewInDays } = body.data
  if (action === 'review' && !reviewInDays) return res.status(400).json({ error: 'Set the next review date' })
  try {
    await transaction(async (tx) => {
      const p = await tx.one('SELECT * FROM host_placements WHERE id = ? AND case_id = ?', [req.params.pid, req.params.id])
      if (!p || !FROM[action].includes(p.status)) throw new Error('This step is not available for the placement')
      if (action === 'start' && !(await tx.one(`SELECT id FROM volunteers WHERE id = ? AND host_status = 'approved'`, [p.volunteer_id]))) {
        throw new Error('This host is no longer approved')
      }
      if (action === 'transition') {
        // The professional provider must have taken her on: a safe house on the case,
        // or an accommodation ("safety") referral the organisation itself accepted.
        const c = await tx.one('SELECT shelter_service_id FROM cases WHERE id = ?', [p.case_id])
        const accepted = await tx.all(`SELECT needs FROM referrals WHERE case_id = ? AND status IN ('accepted','completed')`, [p.case_id])
        if (!c.shelter_service_id && !accepted.some((x) => JSON.parse(x.needs).includes('safety'))) {
          throw new Error('Not yet: assign a safe house, or wait for an organisation to accept a referral that includes safety')
        }
      }
      const now = Date.now()
      await tx.run('UPDATE host_placements SET status = ?, last_note = ?, review_at = ?, updated_at = ? WHERE id = ?',
        [TO[action] ?? p.status, note, reviewInDays ? now + reviewInDays * DAY : p.review_at, now, p.id])
      const text = { start: 'Temporary host stay started', review: 'Temporary placement reviewed', transition: 'Moved from temporary host to an established provider', end: 'Temporary placement ended' }[action]
      await event(tx, p.case_id, req.user.name, text)
    })
    await audit(req.user.name, 'caseworker', `Temporary placement ${action} for ${req.params.id}`)
    publish('cases', 'volunteers')
    res.status(204).end()
  } catch (e) {
    res.status(400).json({ error: e.message })
  }
})

export default r
