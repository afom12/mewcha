// What the survivor may know about her own case. Two rules:
//  1. case_progress holds codes and timestamps only (no free text), written when the real action happens.
//  2. survivorProgress() builds its answer field by field. Host identity, staff and provider notes,
//     risk data and internal case events are never selected into it.
export const record = (tx, caseId, kind, refId = null) =>
  tx.run('INSERT INTO case_progress (case_id, ts, kind, ref_id) VALUES (?,?,?,?)', [caseId, Date.now(), kind, refId])

// Referral states a provider may see: only after her consent, and never after she withdraws it.
export const SHARED = "('sent','accepted','completed','declined')"

// Proof of a next professional placement: a provider's own acceptance of a referral that includes safety.
// A completed referral counts only if completed after this temporary placement began being arranged.
// A caseworker-recorded safe house, a proposed or sent referral, and an older completed one never count.
export async function nextPlacementConfirmed(q, caseId, since) {
  const rows = await q.all(`SELECT needs, status, completed_at FROM referrals WHERE case_id = ? AND status IN ('accepted','completed')`, [caseId])
  return rows.some((r) => JSON.parse(r.needs).includes('safety') && (r.status === 'accepted' || r.completed_at >= since))
}

// The caseworker has confirmed she actually arrived: only then is a shelter referral "completed".
// Uses the existing safe house record on the case, so beds are counted once.
export async function recordArrival(tx, caseId, referral) {
  const now = Date.now()
  await tx.run(`UPDATE referrals SET status = 'completed', completed_at = ?, updated_at = ? WHERE id = ?`, [now, now, referral.id])
  const c = await tx.one('SELECT shelter_service_id FROM cases WHERE id = ?', [caseId])
  if (c.shelter_service_id !== referral.service_id) {
    await tx.run('UPDATE services SET capacity = MAX(capacity - 1, 0) WHERE id = ?', [referral.service_id])
  }
  await tx.run(`UPDATE cases SET shelter_service_id = ?, status = 'sheltered', updated_at = ? WHERE id = ?`, [referral.service_id, now, caseId])
}

// Shelter referrals she has been accepted into and not yet recorded as arrived.
export const acceptedShelters = (q, caseId) => q.all(`SELECT r.id, r.service_id FROM referrals r JOIN services s ON s.id = r.service_id
  WHERE r.case_id = ? AND r.status = 'accepted' AND s.type = 'shelter'`, [caseId])

// q = { all, one }. Returns null when she has no case.
export async function survivorProgress(q, survivorId) {
  const c = await q.one(`SELECT id, status, contacted, grant_amount, payout, shelter_service_id, created_at FROM cases WHERE survivor_id = ?
                         ORDER BY (status = 'independent'), created_at DESC LIMIT 1`, [survivorId])
  if (!c) return null
  const open = c.status !== 'independent'

  const referrals = (await q.all(`SELECT r.id, r.status, r.needs, r.summary, r.updated_at, s.name AS service, s.type FROM referrals r
                                  JOIN services s ON s.id = r.service_id WHERE r.case_id = ? ORDER BY r.created_at DESC`, [c.id]))
    .map((r) => ({
      id: r.id, status: r.status, service: r.service, serviceType: r.type, needs: JSON.parse(r.needs), updatedAt: r.updated_at,
      // The exact words to be shared, so her consent is informed.
      summary: ['proposed', 'sent', 'accepted'].includes(r.status) ? r.summary : null,
    }))

  const p = await q.one('SELECT status, created_at, updated_at FROM host_placements WHERE case_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1', [c.id])
  const confirmed = p ? await nextPlacementConfirmed(q, c.id, p.created_at) : false
  const accommodation = p && {
    state: { planned: 'arranging', active: 'active', transitioned: 'transitioned', ended: 'ended' }[p.status],
    nextConfirmed: p.status === 'transitioned' || confirmed, updatedAt: p.updated_at,
  }

  const payout = c.payout ? JSON.parse(c.payout) : null
  const voucher = await q.one('SELECT status, expires_at FROM cash_codes WHERE case_id = ?', [c.id])
  const assistance = {
    emergency: c.grant_amount ? { amount: c.grant_amount, method: payout?.method, voucher: voucher ? (voucher.status === 'paid' ? 'collected' : voucher.expires_at < Date.now() ? 'expired' : 'waiting') : null } : null,
    recovery: await q.all('SELECT id, purpose, amount, status FROM grant_requests WHERE case_id = ? ORDER BY created_at DESC LIMIT 5', [c.id]),
  }

  const timeline = [
    { kind: 'request_received', ts: c.created_at, service: null },
    ...await q.all(`SELECT g.kind, g.ts, s.name AS service FROM case_progress g LEFT JOIN referrals r ON r.id = g.ref_id AND r.case_id = g.case_id
                    LEFT JOIN services s ON s.id = r.service_id WHERE g.case_id = ? ORDER BY g.id`, [c.id]),
  ]
  const info = [...timeline].reverse().find((e) => e.kind === 'info_requested' || e.kind === 'info_received')
  const infoRequested = open && info?.kind === 'info_requested'
  const request = await q.one(`SELECT kind, created_at AS createdAt, seen_at AS seenAt FROM survivor_requests WHERE case_id = ? AND kind != 'withdrawal' ORDER BY created_at DESC, rowid DESC LIMIT 1`, [c.id])

  const has = (status) => referrals.some((r) => r.status === status)
  const arranging = has('proposed') || has('sent') || has('accepted') || ['arranging', 'active'].includes(accommodation?.state)
  const stage = !open ? 'closed' : arranging ? 'arranging' : c.contacted || c.status !== 'new' ? 'review' : 'received'
  const next = !open ? 'closed'
    : has('proposed') ? 'your_decision'
      : infoRequested ? 'info_needed'
        : accommodation?.state === 'ended' && !accommodation.nextConfirmed ? 'follow_up'
          : accommodation?.state === 'arranging' ? 'stay_to_start'
            : accommodation?.state === 'active' ? (accommodation.nextConfirmed ? 'move' : 'confirm_next')
              : has('sent') ? 'provider_reply'
                : has('accepted') ? 'service'
                  : referrals[0]?.status === 'declined' ? 'follow_up'
                    : stage === 'received' ? 'first_call' : 'unknown'

  return {
    stage, next, infoRequested, referrals, accommodation: accommodation || null, assistance,
    safePlaceRecorded: !!c.shelter_service_id, timeline, request: request || null,
    updatedAt: Math.max(c.created_at, ...timeline.map((e) => e.ts), ...referrals.map((r) => r.updatedAt), p?.updated_at ?? 0),
  }
}
