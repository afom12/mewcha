import { supportNeeds as needsFor, matchProviders } from '../matching.js'
import { Router } from 'express'
import { z } from 'zod'
import { all, one, transaction } from '../db.js'
import { requireRole } from '../auth.js'
import { randomId, sha256, sixDigitCode } from '../security.js'
import { event, message, touchFirstAction, SERVICE_TYPE_LABEL, SERVICE_TYPE_AM, RECOVERY_PURPOSES } from '../ops.js'
import { publish } from '../events.js'
import { audit } from '../audit.js'
import { caseBrief } from '../ai.js'
import placements, { placementsFor } from './placements.js'
import { record, recordArrival, SHARED } from '../progress.js'

const r = Router()
r.use(requireRole('caseworker'))
r.use(placements)

const RANK = { critical: 4, high: 3, medium: 2, low: 1 }

// The wrapped private key is unwrapped in the caseworker's browser with her passphrase.
r.get('/key', async (req, res) => {
  const k = await one('SELECT public_jwk, wrapped_private FROM org_keys WHERE id = ?', ['org'])
  res.json({ publicJwk: JSON.parse(k.public_jwk), wrapped: JSON.parse(k.wrapped_private) })
})

r.get('/overview', async (req, res) => {
  const cases = await all(`SELECT id, display_name AS name, channel, risk_level AS level, status, created_at AS createdAt, survivor_id IS NOT NULL AS isCustomer
                           FROM cases`)
  const done = (s) => s === 'training' || s === 'independent'
  cases.sort((a, b) => done(a.status) - done(b.status) || RANK[b.level] - RANK[a.level] || b.createdAt - a.createdAt)
  const alerts = await all('SELECT a.*, c.display_name AS name FROM alerts a JOIN cases c ON c.id = a.case_id ORDER BY a.ts DESC LIMIT 30')
  const fund = await one('SELECT total FROM fund WHERE id = 1')
  const pending = await all(`SELECT case_id FROM grant_requests WHERE status = 'pending'`)
  const pendingSet = new Set(pending.map((p) => p.case_id))
  for (const c of cases) c.recoveryPending = pendingSet.has(c.id)
  const requests = await all(`SELECT q.id, q.case_id AS caseId, q.kind, q.created_at AS createdAt, c.display_name AS name FROM survivor_requests q
                              JOIN cases c ON c.id = q.case_id WHERE q.seen_at IS NULL ORDER BY (q.kind = 'sooner') DESC, q.created_at`)
  res.json({
    cases, alerts, requests,
    stats: {
      recoveryPending: pending.length,
      newRequests: cases.filter((c) => c.status === 'new').length,
      criticalOpen: cases.filter((c) => c.level === 'critical' && c.status !== 'independent').length,
      inShelter: cases.filter((c) => c.status === 'sheltered').length,
      fund: fund.total,
    },
  })
})

r.get('/cases/:id', async (req, res) => {
  const c = await one('SELECT * FROM cases WHERE id = ?', [req.params.id])
  if (!c) return res.status(404).json({ error: 'Case not found' })
  const events = await all('SELECT ts, actor, text FROM case_events WHERE case_id = ? ORDER BY id DESC LIMIT 20', [c.id])
  const referrals = await all(`SELECT r.id, r.status, r.needs, r.outcome_note AS outcomeNote, r.updated_at AS updatedAt, s.name AS serviceName, s.type
                               FROM referrals r JOIN services s ON s.id = r.service_id WHERE r.case_id = ? ORDER BY r.created_at DESC`, [c.id])
  const code = await one('SELECT status, expires_at AS expiresAt, paid_at AS paidAt, branch FROM cash_codes WHERE case_id = ?', [c.id])
  const shelter = c.shelter_service_id ? await one('SELECT name, area FROM services WHERE id = ?', [c.shelter_service_id]) : null
  const openAlert = await one('SELECT id FROM alerts WHERE case_id = ? ORDER BY ts DESC LIMIT 1', [c.id])
  const recovery = await all(`SELECT id, purpose, amount, note, status, decided_by AS decidedBy, decision_note AS decisionNote, created_at AS createdAt
                              FROM grant_requests WHERE case_id = ? ORDER BY created_at DESC`, [c.id])
  res.json({
    id: c.id, name: c.display_name, channel: c.channel, isCustomer: !!c.survivor_id, status: c.status, contacted: !!c.contacted,
    risk: { level: c.risk_level, score: c.risk_score, max: c.risk_max }, safeTime: c.safe_time,
    encrypted: c.encrypted ? JSON.parse(c.encrypted) : null, grant: c.grant_amount,
    payout: c.payout ? JSON.parse(c.payout) : null, cashCode: code, shelter, createdAt: c.created_at, hasAlert: !!openAlert,
    recovery: recovery.map((g) => ({ ...g, purposeLabel: RECOVERY_PURPOSES[g.purpose]?.[0] ?? g.purpose })),
    placements: await placementsFor(c.id),
    infoRequested: (await one(`SELECT kind FROM case_progress WHERE case_id = ? AND kind IN ('info_requested','info_received') ORDER BY id DESC LIMIT 1`, [c.id]))?.kind === 'info_requested',
    events, referrals: referrals.map((x) => ({ ...x, needs: JSON.parse(x.needs), typeLabel: SERVICE_TYPE_LABEL[x.type] })),
  })
})

r.get('/services', async (req, res) => {
  res.json(await all('SELECT * FROM services ORDER BY type, name'))
})

const actor = (req) => req.user.name

r.post('/cases/:id/contacted', async (req, res) => {
  await transaction(async (tx) => {
    if (await tx.one('SELECT id FROM cases WHERE id = ? AND contacted = 0', [req.params.id])) await record(tx, req.params.id, 'contacted')
    await tx.run(`UPDATE cases SET contacted = 1, status = CASE WHEN status = 'new' THEN 'contacted' ELSE status END WHERE id = ?`, [req.params.id])
    await touchFirstAction(tx, req.params.id)
    await event(tx, req.params.id, actor(req), 'Safe call completed')
  })
  await audit(actor(req), 'caseworker', `Marked safe call on ${req.params.id}`)
  publish('cases')
  res.status(204).end()
})

const grantSchema = z.object({
  amount: z.union([z.literal(1500), z.literal(3000), z.literal(5000)]),
  method: z.enum(['wallet', 'cash', 'mobile']),
  phone: z.string().regex(/^0?[79]\d{8}$/).optional(),
})

// Emergency grant: a human decision, paid from the community fund in one transaction.
// All payouts are SIMULATED in this prototype: no real money moves.
r.post('/cases/:id/grant', async (req, res) => {
  const body = grantSchema.safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Invalid grant' })
  const { amount, method, phone } = body.data
  if (method === 'mobile' && !phone) return res.status(400).json({ error: 'Mobile number required' })
  try {
    const result = await transaction(async (tx) => {
      const c = await tx.one('SELECT * FROM cases WHERE id = ?', [req.params.id])
      if (!c) throw new Error('Case not found')
      if (c.grant_amount) throw new Error('A grant was already approved for this case')
      if (method === 'wallet' && !c.survivor_id) throw new Error('She has no app account. Use a voucher code or mobile money.')
      const fund = await tx.one('SELECT total FROM fund WHERE id = 1')
      if (fund.total < amount) throw new Error('Not enough money in the fund')
      const now = Date.now()
      const payout = { method, ts: now }
      await tx.run('UPDATE fund SET total = total - ?, helped = helped + 1 WHERE id = 1', [amount])
      if (method === 'cash') {
        const code = sixDigitCode()
        payout.code = code
        payout.expiresAt = now + 72 * 3600_000
        await tx.run('INSERT INTO cash_codes (id, code_hash, case_id, amount, created_at, expires_at) VALUES (?,?,?,?,?,?)',
          [randomId('C'), sha256(code), c.id, amount, now, payout.expiresAt])
        await event(tx, c.id, actor(req), `Emergency grant ${amount.toLocaleString()} ETB approved · voucher code issued (valid 72 h, any partner service point)`)
        await message(tx, c.survivor_id,
          `Emergency support approved: ${amount.toLocaleString()} ETB. Collect it at a partner service point with code ${code} within 72 hours. No account or ID needed.`,
          `የአስቸኳይ ድጋፍ ጸድቋል፦ ${amount.toLocaleString()} ብር። በ72 ሰዓት ውስጥ በአጋር አገልግሎት መስጫ ቦታ በኮድ ${code} ውሰጂ። ሂሳብ ወይም መታወቂያ አያስፈልግም።`)
      } else if (method === 'mobile') {
        const p = phone.replace(/^0/, '')
        payout.phoneMasked = `0${p[0]}•• ••• ${p.slice(-3)}`
        await event(tx, c.id, actor(req), `Emergency grant ${amount.toLocaleString()} ETB approved · sent to mobile money ${payout.phoneMasked}`)
        await message(tx, c.survivor_id,
          `Emergency support approved: ${amount.toLocaleString()} ETB was sent to the mobile money number you chose.`,
          `የአስቸኳይ ድጋፍ ጸድቋል፦ ${amount.toLocaleString()} ብር ወደ መረጥሽው የሞባይል ገንዘብ ቁጥር ተልኳል።`)
      } else {
        await tx.run('UPDATE survivors SET wallet_balance = wallet_balance + ? WHERE id = ?', [amount, c.survivor_id])
        await tx.run('INSERT INTO wallet_entries VALUES (?,?,?,?,?,?)', [randomId('w'), c.survivor_id, 'emergency', amount, 'Emergency grant', now])
        await event(tx, c.id, actor(req), `Emergency grant ${amount.toLocaleString()} ETB approved · added to her assistance wallet`)
        await message(tx, c.survivor_id,
          `Emergency support approved: ${amount.toLocaleString()} ETB was added to your assistance wallet.`,
          `የአስቸኳይ ድጋፍ ጸድቋል፦ ${amount.toLocaleString()} ብር ወደ የድጋፍ ቦርሳሽ ገብቷል።`)
      }
      await tx.run(`UPDATE cases SET grant_amount = ?, payout = ?, status = CASE WHEN status IN ('new','contacted') THEN 'supported' ELSE status END WHERE id = ?`,
        [amount, JSON.stringify(payout), c.id])
      await touchFirstAction(tx, c.id)
      await record(tx, c.id, 'emergency_approved')
      return payout
    })
    await audit(actor(req), 'caseworker', `Approved ${amount} ETB grant (${method}) for ${req.params.id}`)
    publish('cases', 'fund', 'survivor')
    res.json(result)
  } catch (e) {
    res.status(400).json({ error: e.message })
  }
})

r.post('/cases/:id/shelter', async (req, res) => {
  const serviceId = z.string().safeParse(req.body?.serviceId)
  if (!serviceId.success) return res.status(400).json({ error: 'Choose a safe house' })
  try {
    await transaction(async (tx) => {
      const sh = await tx.one(`SELECT * FROM services WHERE id = ? AND type = 'shelter' AND verified = 1`, [serviceId.data])
      if (!sh || sh.capacity < 1) throw new Error('No space at this safe house')
      const c = await tx.one('SELECT survivor_id, shelter_service_id FROM cases WHERE id = ?', [req.params.id])
      if (c.shelter_service_id) throw new Error('Already placed')
      await tx.run('UPDATE services SET capacity = capacity - 1 WHERE id = ?', [sh.id])
      await tx.run(`UPDATE cases SET shelter_service_id = ?, status = 'sheltered' WHERE id = ?`, [sh.id, req.params.id])
      await touchFirstAction(tx, req.params.id)
      await event(tx, req.params.id, actor(req), `Safe house "${sh.name}" (${sh.area}) assigned`)
      await record(tx, req.params.id, 'safe_place_recorded')
      await message(tx, c.survivor_id,
        `A safe place is ready (code: ${sh.name}). Your helper will tell you the address by phone. It is never shown in the app.`,
        `አስተማማኝ ማረፊያ ተዘጋጅቷል (ኮድ፦ ${sh.name})። ረዳትሽ አድራሻውን በስልክ ይነግርሻል፤ በመተግበሪያው ላይ በጭራሽ አይታይም።`)
    })
    await audit(actor(req), 'caseworker', `Assigned safe house for ${req.params.id}`)
    publish('cases', 'services', 'survivor')
    res.status(204).end()
  } catch (e) {
    res.status(400).json({ error: e.message })
  }
})

r.post('/cases/:id/pathway', async (req, res) => {
  const status = z.enum(['training', 'independent']).safeParse(req.body?.status)
  if (!status.success) return res.status(400).json({ error: 'Invalid step' })
  // A case cannot be closed while she is still with a temporary host.
  if (status.data === 'independent' && await one(`SELECT id FROM host_placements WHERE case_id = ? AND status IN ('planned','active')`, [req.params.id])) {
    return res.status(409).json({ error: 'Record the transition or end the temporary host placement before closing the case.' })
  }
  await transaction(async (tx) => {
    const c = await tx.one('SELECT survivor_id FROM cases WHERE id = ?', [req.params.id])
    await tx.run('UPDATE cases SET status = ?, updated_at = ? WHERE id = ?', [status.data, Date.now(), req.params.id])
    const text = status.data === 'training' ? 'Enrolled in skills training (Ministry of Labor and Skills)' : 'Independent: job or business secured, case closed safely'
    await event(tx, req.params.id, actor(req), text)
    await record(tx, req.params.id, status.data === 'training' ? 'training' : 'closed')
    // A closed case leaves nothing waiting for her consent.
    if (status.data === 'independent') await tx.run(`UPDATE referrals SET status = 'cancelled', updated_at = ? WHERE case_id = ? AND status = 'proposed'`, [Date.now(), req.params.id])
    if (status.data === 'training') {
      await message(tx, c.survivor_id, 'Next step: you are enrolled in a skills training programme. Your helper will share the details.',
        'ቀጣይ ደረጃ፦ በክህሎት ስልጠና ፕሮግራም ተመዝግበሻል። ረዳትሽ ዝርዝሩን ያካፍልሻል።')
    } else {
      await message(tx, c.survivor_id, 'Congratulations. Your case is closed safely. You can always ask for help again.',
        'እንኳን ደስ አለሽ። ጉዳይሽ በሰላም ተዘግቷል። በማንኛውም ጊዜ እንደገና እርዳታ መጠየቅ ትችያለሽ።')
    }
  })
  publish('cases', 'survivor')
  res.status(204).end()
})

const referralSchema = z.object({
  serviceId: z.string(),
  needs: z.array(z.enum(['health', 'psychosocial', 'legal', 'safety', 'livelihood', 'children'])).min(1).max(6),
  urgency: z.enum(['high', 'medium', 'low']),
  summary: z.string().min(10).max(400),
  // Either she already agreed in the safe call (consent), or she is asked in her private area (askInApp).
  consent: z.boolean(),
  askInApp: z.boolean().optional(),
}).refine((b) => b.consent !== !!b.askInApp)

// Consent-based referral (National GBV Case Management Guideline principles):
// only the minimum she agreed to share is sent; she tells her story once. Until she agrees,
// a proposal stays with the caseworker and her: no provider can see it.
r.post('/cases/:id/referrals', async (req, res) => {
  const body = referralSchema.safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Her consent, at least one need and a short summary are required' })
  const propose = !body.data.consent
  try {
    const id = await transaction(async (tx) => {
      const c = await tx.one('SELECT * FROM cases WHERE id = ?', [req.params.id])
      const s = await tx.one('SELECT * FROM services WHERE id = ? AND verified = 1', [body.data.serviceId])
      if (!c || !s) throw new Error('Unknown case or service')
      if (s.type === 'shelter' && !body.data.needs.includes('safety')) throw new Error('A shelter referral must include the safety need')
      if (c.status === 'independent') throw new Error('This case is closed')
      if (propose && !c.survivor_id) throw new Error('She has no app account: agree it with her in a safe call, then record her consent')
      const dup = await tx.one(`SELECT id FROM referrals WHERE case_id = ? AND service_id = ? AND status IN ('proposed','sent','accepted')`, [c.id, s.id])
      if (dup) throw new Error('There is already an open referral to this service')
      const rid = randomId('R-')
      const now = Date.now()
      const alias = c.display_name.split(' ')[0] + (c.display_name.split(' ')[1] ? ` ${c.display_name.split(' ')[1][0]}.` : '')
      await tx.run(`INSERT INTO referrals (id, case_id, service_id, alias, needs, urgency, safe_time, summary, consent_at, status, created_by, created_at, updated_at, consent_channel, sent_at)
                    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [rid, c.id, s.id, alias, JSON.stringify(body.data.needs), body.data.urgency, c.safe_time, body.data.summary, propose ? 0 : now,
        propose ? 'proposed' : 'sent', req.user.id, now, now, propose ? null : 'caseworker', propose ? null : now])
      await touchFirstAction(tx, c.id)
      await event(tx, c.id, actor(req), propose ? `Referral to ${s.name} proposed; waiting for her consent` : `Referral sent to ${s.name} with her consent`)
      await record(tx, c.id, propose ? 'referral_proposed' : 'referral_sent', rid)
      await message(tx, c.survivor_id,
        propose ? 'Your helper suggests a support service. Nothing is shared unless you agree.' : `Your helper connected you with ${SERVICE_TYPE_LABEL[s.type].toLowerCase()} support. They will only contact you at your safe time.`,
        propose ? 'ረዳትሽ የድጋፍ አገልግሎት ሐሳብ አቅርቧል። ካልተስማማሽ ምንም መረጃ አይጋራም።' : `ረዳትሽ ከ${SERVICE_TYPE_AM[s.type]} አገልግሎት ጋር አገናኝቶሻል። የሚያገኙሽ በመረጥሽው አመቺ ሰዓት ብቻ ነው።`)
      return rid
    })
    await audit(actor(req), 'caseworker', propose ? `Referral ${id} proposed (not shared)` : `Referral ${id} sent (consent recorded)`)
    publish('cases', 'referrals', 'survivor')
    res.json({ id })
  } catch (e) {
    res.status(400).json({ error: e.message })
  }
})

r.post('/cases/:id/referrals/:rid/cancel', async (req, res) => {
  const done = await transaction(async (tx) => {
    const ref = await tx.one(`SELECT id FROM referrals WHERE id = ? AND case_id = ? AND status = 'proposed'`, [req.params.rid, req.params.id])
    if (!ref) return false
    await tx.run(`UPDATE referrals SET status = 'cancelled', updated_at = ? WHERE id = ?`, [Date.now(), ref.id])
    await record(tx, req.params.id, 'referral_cancelled', ref.id)
    await event(tx, req.params.id, actor(req), 'Referral proposal cancelled (nothing was shared)')
    return true
  })
  if (!done) return res.status(409).json({ error: 'Only a proposal that is still waiting can be cancelled' })
  await audit(actor(req), 'caseworker', `Referral ${req.params.rid} proposal cancelled`)
  publish('cases', 'survivor')
  res.status(204).end()
})

// Her actual arrival at a shelter that accepted her. With a temporary host, the placement transition records it instead.
r.post('/cases/:id/referrals/:rid/arrived', async (req, res) => {
  try {
    await transaction(async (tx) => {
      const ref = await tx.one(`SELECT r.id, r.service_id, s.name FROM referrals r JOIN services s ON s.id = r.service_id
                                WHERE r.id = ? AND r.case_id = ? AND r.status = 'accepted' AND s.type = 'shelter'`, [req.params.rid, req.params.id])
      if (!ref) throw new Error('Only a referral the shelter has accepted can be recorded as arrived')
      if (await tx.one(`SELECT id FROM host_placements WHERE case_id = ? AND status IN ('planned','active')`, [req.params.id])) {
        throw new Error('She is with a temporary host: record the move in the Temporary host box')
      }
      await recordArrival(tx, req.params.id, ref)
      await record(tx, req.params.id, 'arrival_recorded', ref.id)
      await event(tx, req.params.id, actor(req), `Arrival at ${ref.name} recorded`)
    })
    await audit(actor(req), 'caseworker', `Recorded shelter arrival for ${req.params.id}`)
    publish('cases', 'services', 'referrals', 'survivor')
    res.status(204).end()
  } catch (e) {
    res.status(400).json({ error: e.message })
  }
})

// "Waiting for information from her" and its resolution. The question itself is asked in the safe call.
r.post('/cases/:id/info', async (req, res) => {
  const state = z.enum(['requested', 'received']).safeParse(req.body?.state)
  if (!state.success || !(await one(`SELECT id FROM cases WHERE id = ? AND status != 'independent'`, [req.params.id]))) return res.status(400).json({ error: 'Not available for this case' })
  await transaction(async (tx) => {
    await record(tx, req.params.id, `info_${state.data}`)
    await event(tx, req.params.id, actor(req), state.data === 'requested' ? 'Information requested from her' : 'Information received from her')
  })
  publish('cases', 'survivor')
  res.status(204).end()
})

r.post('/requests/:id/seen', async (req, res) => {
  const done = await transaction(async (tx) => {
    const q = await tx.one('SELECT * FROM survivor_requests WHERE id = ? AND seen_at IS NULL', [req.params.id])
    if (!q) return false
    await tx.run('UPDATE survivor_requests SET seen_at = ?, seen_by = ? WHERE id = ?', [Date.now(), req.user.name, q.id])
    await event(tx, q.case_id, actor(req), 'Saw her request from the private area')
    await record(tx, q.case_id, 'request_seen')
    return true
  })
  if (!done) return res.status(404).json({ error: 'Not found' })
  publish('cases', 'survivor')
  res.status(204).end()
})

// Recovery grant decision: always a human. Approved money goes to her assistance wallet (simulated).
r.post('/cases/:id/recovery/:rid', async (req, res) => {
  const body = z.object({ decision: z.enum(['approved', 'rejected']), note: z.string().max(300).optional() }).safeParse(req.body)
  if (!body.success) return res.status(400).json({ error: 'Choose approve or reject' })
  try {
    await transaction(async (tx) => {
      const g = await tx.one(`SELECT * FROM grant_requests WHERE id = ? AND case_id = ? AND status = 'pending'`, [req.params.rid, req.params.id])
      if (!g) throw new Error('Request not found or already decided')
      const [en, am] = RECOVERY_PURPOSES[g.purpose]
      if (body.data.decision === 'approved') {
        const fund = await tx.one('SELECT total FROM fund WHERE id = 1')
        if (fund.total < g.amount) throw new Error('Not enough money in the fund')
        await tx.run('UPDATE fund SET total = total - ? WHERE id = 1', [g.amount])
        await tx.run('UPDATE survivors SET wallet_balance = wallet_balance + ? WHERE id = ?', [g.amount, g.survivor_id])
        await tx.run('INSERT INTO wallet_entries VALUES (?,?,?,?,?,?)', [randomId('w'), g.survivor_id, 'recovery', g.amount, `Recovery grant: ${en}`, Date.now()])
        await message(tx, g.survivor_id,
          `Recovery support approved: ${g.amount.toLocaleString()} ETB for ${en} was added to your assistance wallet.`,
          `የማገገሚያ ድጋፍ ጸድቋል፦ ለ${am} ${g.amount.toLocaleString()} ብር ወደ የድጋፍ ቦርሳሽ ገብቷል።`)
      } else {
        await message(tx, g.survivor_id,
          'Your recovery request was not approved this time. Your helper will talk with you about other options.',
          'የማገገሚያ ጥያቄሽ በዚህ ጊዜ አልጸደቀም። ረዳትሽ ስለ ሌሎች አማራጮች ያነጋግርሻል።')
      }
      await tx.run('UPDATE grant_requests SET status = ?, decided_by = ?, decision_note = ?, decided_at = ? WHERE id = ?',
        [body.data.decision, req.user.name, body.data.note ?? null, Date.now(), g.id])
      await event(tx, g.case_id, actor(req), `Recovery grant ${g.amount.toLocaleString()} ETB (${en}) ${body.data.decision}`)
      await record(tx, g.case_id, `recovery_${body.data.decision}`)
    })
    await audit(actor(req), 'caseworker', `Recovery request ${req.params.rid} ${body.data.decision}`)
    publish('cases', 'fund', 'survivor')
    res.status(204).end()
  } catch (e) {
    res.status(400).json({ error: e.message })
  }
})

r.post('/alerts/:id/ack', async (req, res) => {
  await transaction(async (tx) => {
    await tx.run('UPDATE alerts SET acknowledged = 1, ack_by = ? WHERE id = ?', [req.user.name, req.params.id])
    const a = await tx.one('SELECT case_id FROM alerts WHERE id = ?', [req.params.id])
    if (a) await touchFirstAction(tx, a.case_id)
  })
  await audit(actor(req), 'caseworker', `Acknowledged alert ${req.params.id}`)
  publish('alerts')
  res.status(204).end()
})

// AI brief. The caseworker's browser sends what it already decrypted; nothing is stored.
const briefSchema = z.object({
  answers: z.record(z.boolean()).optional(), note: z.string().max(2000).optional(),
  // Optional matching filters chosen by the caseworker. Not stored.
  area: z.string().max(40).optional(), language: z.string().max(30).optional(),
}).strict()

r.post('/cases/:id/ai-brief', async (req, res) => {
  const body = briefSchema.safeParse(req.body ?? {})
  if (!body.success) return res.status(400).json({ error: 'Invalid input' })
  const c = await one('SELECT * FROM cases WHERE id = ?', [req.params.id])
  if (!c) return res.status(404).json({ error: 'Case not found' })
  const refs = await all(`SELECT s.type FROM referrals r JOIN services s ON s.id = r.service_id WHERE r.case_id = ? AND r.status IN ${SHARED}`, [c.id])
  const hasAlert = !!(await one('SELECT id FROM alerts WHERE case_id = ? AND acknowledged = 0', [c.id]))
  const { area = '', language = '', ...caseInput } = body.data
  const brief = await caseBrief({
    ...caseInput, channel: c.channel, status: c.status, safeTime: c.safe_time, hasAlert,
    grant: c.grant_amount, shelter: c.shelter_service_id, referrals: refs,
  })
  // Support needs and matching are deterministic: documented needs only, registered providers only.
  const recovery = await all('SELECT purpose FROM grant_requests WHERE case_id = ?', [c.id])
  const supportNeeds = needsFor({ answers: caseInput.answers, note: caseInput.note, recovery })
  const services = await all('SELECT * FROM services')
  const matches = matchProviders(supportNeeds, services, { children: caseInput.answers?.children === true, area, language })
  await audit(actor(req), 'caseworker', `Generated AI brief for ${c.id} (${brief.engine}); ${matches.recommended.length} provider matches`)
  res.json({ ...brief, supportNeeds, matches })
})

export default r
