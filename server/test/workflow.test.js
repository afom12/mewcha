// Caseworker-controlled referrals and placements, and what the survivor sees.
// Self-contained: node server/test/workflow.test.js (starts its own API on a throwaway database).
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { stayLines, helperMessages, hasHistory } from '../../src/lib/progress.js'

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mewcha-wf-'))
const url = `file:${path.join(dir, 'wf.db').replace(/\\/g, '/')}`
const PORT = 8791
const BASE = `http://localhost:${PORT}`
const server = spawn(process.execPath, ['src/index.js'], { cwd: serverDir, env: { ...process.env, PORT: String(PORT), DATABASE_URL: url, DEMO_MODE: 'true' }, stdio: 'ignore' })
process.on('exit', () => server.kill())
for (let i = 0; ; i++) {
  try { if ((await fetch(`${BASE}/api/health`)).ok) break } catch { /* not up yet */ }
  if (i > 100) throw new Error('API did not start')
  await new Promise((r) => setTimeout(r, 100))
}

class Client {
  jar = {}
  async req(method, p, body) {
    const r = await fetch(BASE + p, { method, headers: { Cookie: Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join('; '), 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
    for (const c of r.headers.getSetCookie()) { const [kv] = c.split(';'); const [k, ...v] = kv.split('='); this.jar[k] = v.join('=') }
    return { status: r.status, data: (r.headers.get('content-type') ?? '').includes('json') ? await r.json() : null }
  }
  get(p) { return this.req('GET', p) }
  post(p, b = {}) { return this.req('POST', p, b) }
}
let n = 0
const ok = (m) => console.log(`  ✓ ${++n}. ${m}`)
const staff = async (username) => { const c = new Client(); assert.equal((await c.post('/api/auth/login', { username, password: 'Mewcha#2026' })).status, 200); return c }
const [cw, osc, legal, teller, admin] = await Promise.all(['hana', 'osc', 'legal', 'teller', 'admin'].map(staff))
const anon = new Client()

const box = { alg: 'test', iv: 'aaaa', ct: 'bbbb', key: 'cccc' }
const phone = new Client()
await phone.post('/api/s/link', { phone: '0900000001', pin: '1234' })
await phone.post('/api/s/login', { pin: '5678' })
const view = async (p = phone) => (await p.get('/api/s/private')).data.progress
assert.equal(await view(), null)
assert.equal((await phone.post('/api/s/requests', { kind: 'update' })).status, 409); ok('no case yet: no progress, and an update request creates nothing')
assert.equal((await phone.post('/api/s/help', { risk: { level: 'high', score: 7, max: 19 }, safeTime: 'morning', encrypted: box })).status, 400); ok('help without a full name is rejected')
assert.equal((await phone.post('/api/s/help', { fullName: 'Fiyda', risk: { level: 'high', score: 7, max: 19 }, safeTime: 'morning', encrypted: box })).status, 200)
const cases = async () => (await cw.get('/api/cw/overview')).data.cases
const mine = (await cases()).find((c) => c.name === 'Fiyda').id
let p = await view()
assert.equal(p.stage, 'received'); assert.equal(p.next, 'first_call'); assert.deepEqual(p.timeline.map((e) => e.kind), ['request_received']); ok('request received, waiting for review')
const stored = (await phone.get('/api/s/private')).data.messages
assert.ok(stored.length && Object.values(helperMessages(stored)).every((m) => !m)); assert.equal(hasHistory(p.timeline), false); ok('a new request adds no repeated or demo-wording update and no history')

// Only a caseworker initiates
const referral = { serviceId: 'svc-osc', needs: ['health', 'safety'], urgency: 'high', summary: 'Adult woman. Needs a medical check and a safe next step.', consent: false, askInApp: true }
const host = { hostId: 'V-2027', survivorAgreed: true, people: 1, withChildren: false, suitabilityNote: 'INTERNAL suitability note.', transitionPlan: 'INTERNAL transition plan.', reviewInDays: 2 }
for (const c of [osc, legal, teller, admin, anon, phone]) {
  assert.ok([401, 403].includes((await c.post(`/api/cw/cases/${mine}/referrals`, referral)).status))
  assert.ok([401, 403].includes((await c.post(`/api/cw/cases/${mine}/placements`, host)).status))
}
assert.equal((await osc.post('/api/provider/referrals', referral)).status, 404); ok('only a caseworker can start a referral or a placement')

// Nothing reaches the provider before consent
const inbox = async (c = osc) => (await c.get('/api/provider/referrals')).data.referrals
assert.equal((await cw.post(`/api/cw/cases/${mine}/referrals`, { ...referral, askInApp: false })).status, 400)
const rid = (await cw.post(`/api/cw/cases/${mine}/referrals`, referral)).data.id
assert.ok(!(await inbox()).some((r) => r.id === rid))
assert.equal((await osc.post(`/api/provider/referrals/${rid}`, { status: 'accepted' })).status, 404); ok('a proposed referral is invisible to the provider and cannot be accepted')
p = await view()
assert.equal(p.next, 'your_decision'); assert.equal(p.referrals[0].status, 'proposed'); assert.equal(p.referrals[0].summary, referral.summary); ok('she sees the proposal and exactly what would be shared')

// A second survivor cannot see or answer it
const { createClient } = await import(pathToFileURL(path.join(serverDir, 'node_modules/@libsql/client/lib-esm/node.js')).href)
const db = createClient({ url })
const first = (await db.execute(`SELECT * FROM survivors WHERE id = 's-selam'`)).rows[0]
await db.execute({ sql: 'INSERT INTO survivors (id, name, phone, account_no, pin_normal, pin_secret, pin_duress) VALUES (?,?,?,?,?,?,?)',
  args: ['s-other', 'Other Test', '0900000009', '1000 0000 0009', first.pin_normal, first.pin_secret, first.pin_duress] })
const other = new Client()
await other.post('/api/s/link', { phone: '0900000009', pin: '1234' }); await other.post('/api/s/login', { pin: '5678' })
assert.equal(await view(other), null)
for (const decision of ['consent', 'decline', 'withdraw']) assert.equal((await other.post(`/api/s/referrals/${rid}`, { decision })).status, 404)
await other.post('/api/s/help', { fullName: 'Other Test', risk: { level: 'low', score: 1, max: 19 }, safeTime: 'evening', encrypted: box })
const theirs = await view(other)
assert.equal(theirs.referrals.length, 0); assert.deepEqual(theirs.timeline.map((e) => e.kind), ['request_received']); ok('another survivor sees only her own case and cannot answer this referral')
const duress = new Client(); duress.jar.mw_dev = phone.jar.mw_dev; await duress.post('/api/s/login', { pin: '4321' })
assert.equal((await duress.get('/api/s/private')).status, 404)
assert.equal((await duress.post(`/api/s/referrals/${rid}`, { decision: 'consent' })).status, 404); ok('the danger PIN cannot see the case or consent')

// Consent, provider steps
assert.equal((await phone.post(`/api/s/referrals/${rid}`, { decision: 'consent' })).status, 204)
assert.ok((await inbox()).some((r) => r.id === rid && r.status === 'sent'))
assert.ok(!(await inbox(legal)).some((r) => r.id === rid))
assert.equal((await legal.post(`/api/provider/referrals/${rid}`, { status: 'accepted' })).status, 404); ok('sent only after her consent, and only to the chosen provider')
assert.equal((await view()).referrals[0].status, 'sent')
assert.equal((await osc.post(`/api/provider/referrals/${rid}`, { status: 'completed', note: 'x' })).status, 409); ok('sent is not accepted; it cannot jump to completed')

// Temporary host
assert.equal((await cw.post(`/api/cw/cases/${mine}/placements`, { ...host, hostId: 'V-2041' })).status, 400)
assert.equal((await cw.post(`/api/cw/cases/${mine}/placements`, { ...host, survivorAgreed: false })).status, 400); ok('only an approved host, and only with her agreement')
assert.equal((await view()).accommodation, null)
const pid = (await cw.post(`/api/cw/cases/${mine}/placements`, host)).data.id
p = await view()
assert.equal(stayLines(p.accommodation)[0], 'Temporary accommodation is being arranged.'); assert.equal(p.accommodation.nextConfirmed, false); ok('shown as being arranged; a sent referral is not a confirmation')
const move = (action) => cw.post(`/api/cw/cases/${mine}/placements/${pid}`, { action, note: 'INTERNAL step note' })
await move('start')
assert.deepEqual(stayLines((await view()).accommodation), ['Your temporary accommodation is active.', 'Your next placement is not confirmed yet.'])
assert.equal((await move('transition')).status, 400); ok('active; transition refused before a provider accepts')
await cw.post(`/api/cw/cases/${mine}/shelter`, { serviceId: 'sh-juniper' })
assert.equal((await view()).accommodation.nextConfirmed, false); assert.equal((await move('transition')).status, 400); ok('a recorded safe house does not confirm the next placement')
assert.equal((await osc.post(`/api/provider/referrals/${rid}`, { status: 'accepted' })).status, 204)
assert.ok(stayLines((await view()).accommodation).includes('Your next placement has been confirmed.')); ok('confirmed only after the receiving provider accepts')
assert.equal((await osc.post(`/api/provider/referrals/${rid}`, { status: 'completed' })).status, 400)
assert.equal((await osc.post(`/api/provider/referrals/${rid}`, { status: 'accepted' })).status, 409); ok('completion needs a confirming note; steps cannot repeat')
await move('transition')
assert.deepEqual(stayLines((await view()).accommodation), ['Your transition has been completed.']); ok('transition shown only after the caseworker records it')

// Ended with no next placement; an older completed referral is not proof
await osc.post(`/api/provider/referrals/${rid}`, { status: 'completed', note: 'INTERNAL provider note' })
await db.execute(`UPDATE cases SET shelter_service_id = NULL WHERE id = '${mine}'`)
await new Promise((r) => setTimeout(r, 20))
const pid2 = (await cw.post(`/api/cw/cases/${mine}/placements`, host)).data.id
await cw.post(`/api/cw/cases/${mine}/placements/${pid2}`, { action: 'start', note: 'INTERNAL again' })
assert.equal((await cw.post(`/api/cw/cases/${mine}/placements/${pid2}`, { action: 'transition', note: 'INTERNAL try' })).status, 400); ok('an older completed referral does not confirm a new placement')
await cw.post(`/api/cw/cases/${mine}/placements/${pid2}`, { action: 'end', note: 'INTERNAL end reason' })
p = await view()
assert.equal(p.next, 'follow_up'); assert.deepEqual(stayLines(p.accommodation), ['Your temporary accommodation has ended.', 'Your next placement is not confirmed yet.', 'Your helper needs to follow up.']); ok('an unconfirmed ending is shown honestly')

// Decline and withdraw
const legalRef = { ...referral, serviceId: 'svc-legal', needs: ['legal'] }
const r2 = (await cw.post(`/api/cw/cases/${mine}/referrals`, legalRef)).data.id
assert.equal((await phone.post(`/api/s/referrals/${r2}`, { decision: 'decline' })).status, 204)
assert.equal((await phone.post(`/api/s/referrals/${r2}`, { decision: 'consent' })).status, 409)
assert.ok(!(await inbox(legal)).some((r) => r.id === r2)); ok('a declined proposal is never shared')
const r3 = (await cw.post(`/api/cw/cases/${mine}/referrals`, { ...legalRef, consent: true, askInApp: false })).data.id
assert.ok((await inbox(legal)).some((r) => r.id === r3))
assert.equal((await phone.post(`/api/s/referrals/${r3}`, { decision: 'withdraw' })).status, 204)
assert.ok(!(await inbox(legal)).some((r) => r.id === r3))
assert.equal((await legal.post(`/api/provider/referrals/${r3}`, { status: 'accepted' })).status, 404); ok('withdrawal removes it from the provider')

// Requests for an update
const before = (await cases()).length
const queue = async () => (await cw.get('/api/cw/overview')).data.requests.filter((q) => q.caseId === mine)
assert.ok((await queue()).some((q) => q.kind === 'withdrawal'))
await phone.post('/api/s/requests', { kind: 'update' }); await phone.post('/api/s/requests', { kind: 'update' }); await phone.post('/api/s/requests', { kind: 'sooner' })
const waiting = (await queue()).filter((q) => q.kind !== 'withdrawal')
assert.equal(waiting.length, 1); assert.equal(waiting[0].kind, 'sooner'); assert.equal((await cases()).length, before); ok('one request on the existing case reaches the caseworker; no new case')
assert.equal((await osc.post(`/api/cw/requests/${waiting[0].id}/seen`)).status, 403)
await cw.post(`/api/cw/requests/${waiting[0].id}/seen`)
assert.ok((await view()).request.seenAt); ok('she sees that her request was seen')

// Assistance and information requests
await cw.post(`/api/cw/cases/${mine}/info`, { state: 'requested' })
assert.equal((await view()).infoRequested, true)
await cw.post(`/api/cw/cases/${mine}/info`, { state: 'received' })
await phone.post('/api/s/recovery', { purpose: 'rent', amount: 2000 })
assert.equal((await view()).assistance.recovery[0].status, 'pending')
const gid = (await cw.get(`/api/cw/cases/${mine}`)).data.recovery[0].id
await cw.post(`/api/cw/cases/${mine}/recovery/${gid}`, { decision: 'approved', note: 'INTERNAL decision note' })
await cw.post(`/api/cw/cases/${mine}/grant`, { amount: 1500, method: 'cash' })
p = await view()
const notes = helperMessages((await phone.get('/api/s/private')).data.messages)
assert.match(notes.voucher.text.en, /code \d{6}/); assert.ok(!/savings/i.test(JSON.stringify(notes))); assert.equal(hasHistory(p.timeline), true)
assert.equal(p.assistance.recovery[0].status, 'approved'); assert.equal(p.assistance.emergency.voucher, 'waiting'); assert.equal(p.infoRequested, false); ok('information and assistance status follow the real events')

// Privacy
const all = JSON.stringify(p) + JSON.stringify((await phone.get('/api/s/private')).data)
assert.ok(!/INTERNAL|Meseret A|0911100020|host4@|Lideta church|private_room|V-2027|Demo Reference|Hana T|Dr\. Meseret|"risk|score/.test(all), all.match(/INTERNAL|Meseret A|0911100020|V-2027|Hana T|score/)?.[0]); ok('no host identity, internal or provider notes, staff names or risk data reach her')
assert.ok(p.timeline.every((e) => Number.isInteger(e.ts) && e.ts <= Date.now() && Object.keys(e).sort().join() === 'kind,service,ts')); ok('the timeline holds only codes, service names and real timestamps')

// Shelters use the same provider portal and referral records
const [acacia, olive, juniper] = await Promise.all(['acacia', 'olive', 'juniper'].map(staff))
const me = (await acacia.get('/api/auth/me?role=provider')).data
assert.equal(me.service_id, 'sh-acacia'); assert.equal(me.service.type, 'shelter')
for (const path of ['/api/cw/overview', `/api/cw/cases/${mine}`, '/api/admin/services']) assert.equal((await acacia.get(path)).status, 403, path)
ok('shelter staff sign in to their own organisation and reach no caseworker or admin data')
const toShelter = { serviceId: 'sh-acacia', needs: ['safety'], urgency: 'high', summary: 'Adult woman needing a safe place.', consent: false, askInApp: true }
for (const c of [acacia, olive]) assert.ok([401, 403].includes((await c.post(`/api/cw/cases/${mine}/referrals`, toShelter)).status))
assert.equal((await cw.post(`/api/cw/cases/${mine}/referrals`, { ...toShelter, needs: ['legal'] })).status, 400); ok('only the caseworker sends to a shelter, and it must include safety')
const beds = async (id) => (await cw.get('/api/cw/services')).data.find((s) => s.id === id).capacity
const sid = (await cw.post(`/api/cw/cases/${mine}/referrals`, toShelter)).data.id
assert.equal((await inbox(acacia)).length, 0)
assert.equal((await acacia.post(`/api/provider/referrals/${sid}`, { status: 'accepted' })).status, 404); ok('a shelter sees nothing before her consent')
await phone.post(`/api/s/referrals/${sid}`, { decision: 'consent' })
assert.deepEqual((await inbox(acacia)).map((r) => r.id), [sid])
for (const c of [olive, juniper, osc, legal]) {
  assert.ok(!(await inbox(c)).some((r) => r.id === sid))
  assert.equal((await c.post(`/api/provider/referrals/${sid}`, { status: 'accepted' })).status, 404)
}
ok('only the receiving organisation can see or answer it')

const no = (await cw.post(`/api/cw/cases/${mine}/referrals`, { ...toShelter, serviceId: 'sh-olive', consent: true, askInApp: false })).data.id
assert.equal((await olive.post(`/api/provider/referrals/${no}`, { status: 'declined', note: 'SHELTERNOTE no room this week' })).status, 204)
p = await view()
assert.equal(p.referrals.find((r) => r.id === no).status, 'declined'); assert.ok(p.timeline.some((e) => e.kind === 'referral_declined' && e.service === 'Olive'))
assert.ok((await cw.get(`/api/cw/cases/${mine}`)).data.referrals.find((r) => r.id === no).outcomeNote.includes('SHELTERNOTE'))
assert.ok(!JSON.stringify((await phone.get('/api/s/private')).data).includes('SHELTERNOTE')); ok('decline reaches her timeline; the response goes to the caseworker only')

const arrive = (c, ref) => c.post(`/api/cw/cases/${mine}/referrals/${ref}/arrived`)
assert.equal((await arrive(cw, sid)).status, 400)
const free = await beds('sh-acacia')
assert.equal((await acacia.post(`/api/provider/referrals/${sid}`, { status: 'accepted', note: 'We can receive her.' })).status, 204)
p = await view()
assert.equal(p.referrals.find((r) => r.id === sid).status, 'accepted'); assert.equal(p.safePlaceRecorded, false); assert.equal(await beds('sh-acacia'), free)
assert.ok(p.timeline.some((e) => e.kind === 'referral_accepted' && e.service === 'Acacia') && !p.timeline.some((e) => e.kind === 'arrival_recorded')); ok('acceptance shows as willing to receive, not as arrived')
assert.equal((await acacia.post(`/api/provider/referrals/${sid}`, { status: 'completed', note: 'She is here' })).status, 403)
for (const c of [acacia, olive, osc, teller, admin, phone]) assert.ok([401, 403].includes((await arrive(c, sid)).status))
ok('neither the shelter nor anyone but the caseworker can record arrival')
assert.equal((await arrive(cw, sid)).status, 204)
p = await view()
assert.equal(p.referrals.find((r) => r.id === sid).status, 'completed'); assert.ok(p.safePlaceRecorded && p.timeline.some((e) => e.kind === 'arrival_recorded'))
assert.equal(await beds('sh-acacia'), free - 1); assert.equal((await arrive(cw, sid)).status, 400); ok('the caseworker records arrival once; one bed is counted once')

// With a temporary host, the existing placement transition is the arrival record
await db.execute(`UPDATE cases SET shelter_service_id = NULL WHERE id = '${mine}'`)
const jid = (await cw.post(`/api/cw/cases/${mine}/referrals`, { ...toShelter, serviceId: 'sh-juniper', consent: true, askInApp: false })).data.id
const stay = (await cw.post(`/api/cw/cases/${mine}/placements`, host)).data.id
const step = (action) => cw.post(`/api/cw/cases/${mine}/placements/${stay}`, { action, note: 'INTERNAL shelter move' })
await step('start')
assert.equal((await step('transition')).status, 400)
await juniper.post(`/api/provider/referrals/${jid}`, { status: 'accepted' })
assert.equal((await view()).accommodation.state, 'active'); assert.equal((await view()).accommodation.nextConfirmed, true)
assert.equal((await arrive(cw, jid)).status, 400)
const left = await beds('sh-juniper')
assert.equal((await step('transition')).status, 204)
p = await view()
assert.equal(p.accommodation.state, 'transitioned'); assert.equal(p.referrals.find((r) => r.id === jid).status, 'completed'); assert.equal(await beds('sh-juniper'), left - 1); ok('from a temporary host: shelter acceptance confirms, only the caseworker transition completes')

db.close()
console.log(`\nAll ${n} workflow checks passed.`)
process.exit(0)
