// Shared case operations used by several routes.
import { randomId } from './security.js'

export const LEVELS = ['critical', 'high', 'medium', 'low']
export const STATUSES = ['new', 'contacted', 'supported', 'sheltered', 'training', 'independent']
export const SAFE_TIMES = ['morning', 'afternoon', 'evening']

export const event = (tx, caseId, actor, text) =>
  tx.run('INSERT INTO case_events (case_id, ts, actor, text) VALUES (?,?,?,?)', [caseId, Date.now(), actor, text])

// Messages to the survivor appear only inside her private area, written as ordinary "savings" updates.
export const message = (tx, survivorId, text) =>
  survivorId && tx.run('INSERT INTO messages VALUES (?,?,?,?)', [randomId('m'), survivorId, text, Date.now()])

export const openCaseFor = (tx, survivorId) =>
  tx.one(`SELECT * FROM cases WHERE survivor_id = ? AND status != 'independent' ORDER BY created_at DESC LIMIT 1`, [survivorId])

export async function touchFirstAction(tx, caseId) {
  await tx.run('UPDATE cases SET first_action_at = COALESCE(first_action_at, ?), updated_at = ? WHERE id = ?', [Date.now(), Date.now(), caseId])
}

// Silent alert: danger PIN (app or USSD), hold-for-help, or a branch referral.
export async function raiseAlert(tx, { survivorId = null, name, channel, detail, level = 'critical', encrypted = null, safeTime = null }) {
  const now = Date.now()
  let c = survivorId ? await openCaseFor(tx, survivorId) : null
  if (!c) {
    const id = randomId('M-')
    await tx.run(`INSERT INTO cases (id, survivor_id, display_name, channel, risk_level, safe_time, encrypted, status, created_at, updated_at)
                  VALUES (?,?,?,?,?,?,?, 'new', ?, ?)`, [id, survivorId, name, channel, level, safeTime, encrypted ? JSON.stringify(encrypted) : null, now, now])
    c = { id }
  } else {
    await tx.run(`UPDATE cases SET risk_level = 'critical', updated_at = ? WHERE id = ?`, [now, c.id])
  }
  await event(tx, c.id, 'system', detail)
  await tx.run('INSERT INTO alerts (id, case_id, channel, detail, ts) VALUES (?,?,?,?,?)', [randomId('A'), c.id, channel, detail, now])
  return c.id
}

export function pathwayFor(status) {
  return { new: 'requested', contacted: 'requested', supported: 'supported', sheltered: 'sheltered', training: 'training', independent: 'independent' }[status] ?? 'none'
}

export const SERVICE_TYPE_LABEL = {
  one_stop: 'One-Stop Centre', legal: 'Legal aid', psychosocial: 'Counselling', health: 'Health care',
  shelter: 'Safe house', livelihood: 'Skills & work',
}
