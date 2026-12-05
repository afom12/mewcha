// End-to-end API test: run with the server on :8787 →  node test/api.test.js
import assert from 'node:assert/strict'

const BASE = process.env.API ?? 'http://localhost:8787'
class Client {
  constructor() { this.jar = {} }
  async req(method, path, body, form = false) {
    const headers = { Cookie: Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join('; ') }
    let payload
    if (body !== undefined) {
      headers['Content-Type'] = form ? 'application/x-www-form-urlencoded' : 'application/json'
      payload = form ? new URLSearchParams(body).toString() : JSON.stringify(body)
    }
    const r = await fetch(BASE + path, { method, headers, body: payload })
    for (const c of r.headers.getSetCookie()) {
      const [kv] = c.split(';'); const [k, ...v] = kv.split('='); const val = v.join('=')
      if (val === '' || /Expires=Thu, 01 Jan 1970/.test(c)) delete this.jar[k]; else this.jar[k] = val
    }
    const type = r.headers.get('content-type') ?? ''
    const data = type.includes('json') ? await r.json() : await r.text()
    return { status: r.status, data }
  }
  get(p) { return this.req('GET', p) }
  post(p, b, f) { return this.req('POST', p, b ?? {}, f) }
  patch(p, b) { return this.req('PATCH', p, b) }
}

const box = { alg: 'test', iv: 'aaaa', ct: 'bbbb', key: 'cccc' }
let step = 0
const ok = (msg) => console.log(`  ✓ ${++step}. ${msg}`)

await new Client().post('/api/demo/reset')
const phone = new Client()

// Survivor: link phone + three PIN modes
assert.equal((await phone.post('/api/s/link', { phone: '0900000001', pin: '4321' })).status, 401); ok('danger PIN cannot link a phone')
assert.equal((await phone.post('/api/s/link', { phone: '0900000001', pin: '1234' })).status, 200); ok('phone linked with normal PIN')

let r = await phone.post('/api/s/login', { pin: '1234' }); assert.equal(r.data.view, 'notes')
assert.equal((await phone.get('/api/s/private')).status, 404); ok('normal PIN cannot open private area')
const notes = (await phone.get('/api/s/notes')).data.notes; assert.ok(notes.length >= 4 && notes.every((n) => !/help|case|wallet/i.test(n.text))); ok('normal PIN opens only ordinary private notes')
assert.equal((await phone.post('/api/s/notes', { text: 'Pick up bread' })).status, 201); ok('notes are a real, working feature')

const normalResp = JSON.stringify((await phone.post('/api/s/login', { pin: '1234' })).data)
const duressResp = JSON.stringify((await phone.post('/api/s/login', { pin: '4321' })).data)
assert.equal(normalResp, duressResp); ok('duress response is identical to normal')
assert.equal((await phone.get('/api/s/private')).status, 404); ok('duress session cannot reach private area')
assert.equal((await phone.post('/api/s/login', { pin: '0000' })).status, 401); ok('wrong PIN rejected')

r = await phone.post('/api/s/login', { pin: '5678' }); assert.equal(r.data.view, 'private')
let priv = (await phone.get('/api/s/private')).data; assert.equal(priv.wallet.balance, 0); assert.equal(priv.safetyPlanSeen, false)
ok('secret PIN: private area with assistance wallet')
assert.equal((await phone.post('/api/s/help', { risk: { level: 'critical', score: 15, max: 19 }, safeTime: 'afternoon', encrypted: box })).status, 400); ok('help without full name refused')
assert.equal((await phone.post('/api/s/help', { fullName: 'Fiyda', risk: { level: 'critical', score: 15, max: 19 }, safeTime: 'afternoon', encrypted: box })).status, 200); ok('encrypted help request stored with demo full name')
assert.equal((await phone.post('/api/s/help', { fullName: 'Fiyda', risk: { level: 'critical', score: 15, max: 19 }, safeTime: 'afternoon', encrypted: { plain: 'text' } })).status, 400); ok('unencrypted help request refused')
assert.equal((await phone.post('/api/s/recovery', { purpose: 'rent', amount: 999 })).status, 400); ok('invalid recovery amount refused')
assert.equal((await phone.post('/api/s/recovery', { purpose: 'business', amount: 10000, note: 'Tailoring machine' })).status, 204)
assert.equal((await phone.post('/api/s/recovery', { purpose: 'rent', amount: 2000 })).status, 400); ok('recovery request sent; only one pending at a time')
const msgs = (await phone.get('/api/s/private')).data.messages
assert.ok(msgs[0].text.en && msgs[0].text.am && msgs[0].text.am !== msgs[0].text.en); ok('messages to her come in English and Amharic')
const g = (await phone.post('/api/s/guide', { question: 'Do I have to go to the police?', lang: 'en' })).data
assert.ok(g.answer.includes('police') && g.sources.length); ok(`AI guide answers from approved sources (${g.engine})`)
const gam = (await phone.post('/api/s/guide', { question: 'ገንዘብ እፈልጋለሁ ሂሳብ የለኝም', lang: 'am' })).data
assert.ok(gam.answer.length > 10); ok('AI guide answers in Amharic')
assert.equal((await phone.post('/api/s/leave-private')).status, 204)
assert.equal((await phone.get('/api/s/private')).status, 404); ok('quick exit downgrades the server session')
assert.equal((await phone.post('/api/s/hold')).status, 204); ok('hold-for-help accepted')

// Permissions
const anon = new Client()
assert.equal((await anon.get('/api/cw/overview')).status, 401); ok('no login → 401')
const osc = new Client(); await osc.post('/api/auth/login', { username: 'osc', password: 'Mewcha#2026' })
assert.equal((await osc.get('/api/cw/overview')).status, 403); ok('provider cannot open caseworker API → 403')
assert.equal((await anon.post('/api/auth/login', { username: 'hana', password: 'wrong' })).status, 401); ok('wrong staff password rejected')

// Caseworker
const cw = new Client(); assert.equal((await cw.post('/api/auth/login', { username: 'hana', password: 'Mewcha#2026' })).status, 200)
const ov = (await cw.get('/api/cw/overview')).data
const selam = ov.cases.find((c) => c.name === 'Fiyda')
assert.ok(selam && selam.level === 'critical'); assert.equal(ov.cases[0].level, 'critical'); ok('Fiyda’s case is critical and sorted first')
assert.ok(ov.alerts.filter((a) => a.name === 'Fiyda').length >= 2); ok('duress + hold alerts reached the caseworker')
const key = (await cw.get('/api/cw/key')).data; assert.ok(key.wrapped.ct && !JSON.stringify(key).includes('"d"')); ok('private key only delivered wrapped')
const detail = (await cw.get(`/api/cw/cases/${selam.id}`)).data; assert.deepEqual(detail.encrypted, box); ok('case stores ciphertext only')
const brief = (await cw.post(`/api/cw/cases/${selam.id}/ai-brief`, { answers: { threatToKill: true, choked: true, children: true }, note: 'He hurt my wrist' })).data
assert.ok(brief.suggestedSteps[0].includes('Do not call')); ok(`AI brief respects the danger alert (${brief.engine})`)

// Provider matching: documented needs only, registered providers only, unknowns stay unknown
const needIds = (b) => b.supportNeeds.map((n) => n.need)
assert.deepEqual(needIds(brief), ['medical', 'employment']); assert.ok(brief.supportNeeds[0].evidence.some((e) => /hurt|wrist/.test(e)) && brief.supportNeeds[1].evidence.some((e) => /recovery support for business/.test(e))); ok('support needs come only from documented answers, note and her own requests, with evidence')
const refsBefore = (await osc.get('/api/provider/referrals')).data.referrals.length
const allServices = (await cw.get('/api/cw/services')).data
assert.ok(brief.matches.recommended.length > 0 && brief.matches.recommended.every((m) => allServices.some((s) => s.id === m.id && s.verified))); ok('matches are real, verified, registered providers')
const m1 = (await cw.post(`/api/cw/cases/${selam.id}/ai-brief`, { answers: { leaveToday: true, children: true }, note: 'He hurt my wrist. I want to know about custody.' })).data
assert.deepEqual(needIds(m1), ['accommodation', 'medical', 'legal', 'employment'])
assert.ok(m1.matches.notAvailable.some((p) => p.id === 'sh-olive' && p.blocked.some((x) => /children/.test(x)))); ok('eligibility: a shelter that does not take children is not recommended')
assert.ok(m1.matches.notAvailable.some((p) => p.id === 'svc-clinic' && p.blocked.some((x) => /Not accepting/.test(x)))); ok('availability: a provider not accepting referrals is not recommended')
const legalMatch = m1.matches.recommended.find((p) => p.id === 'svc-legal'); assert.ok(legalMatch && legalMatch.accepting === null && legalMatch.unknown.some((x) => /availability not registered/.test(x))); ok('unknown availability is shown as unknown, never as confirmed')
const juniper = m1.matches.recommended.find((p) => p.id === 'sh-juniper'); assert.ok(juniper && juniper.unknown.some((x) => /children/.test(x))); ok('unknown eligibility is flagged for the caseworker to confirm')
const meron = ov.cases.find((c) => c.name === 'Meron K.')
const m2 = (await cw.post(`/api/cw/cases/${meron.id}/ai-brief`, { answers: {}, note: 'My daughter needs help with school.' })).data
assert.deepEqual(needIds(m2), ['education']); assert.equal(m2.matches.recommended.length, 0); assert.deepEqual(m2.matches.unmet.map((u) => u.need), ['education']); ok('no-match: unmet needs are reported, nothing invented')
const m3 = (await cw.post(`/api/cw/cases/${meron.id}/ai-brief`, { answers: {}, note: 'I am scared and cannot sleep', area: 'Bole', language: 'Tigrinya' })).data
assert.equal(m3.matches.recommended[0].id, 'svc-counsel'); assert.ok(m3.matches.recommended[0].reasons.some((x) => /Covers Bole/.test(x)) && m3.matches.recommended[0].reasons.some((x) => /Tigrinya/.test(x)))
assert.ok(m3.matches.recommended.find((p) => p.id === 'svc-osc').unknown.some((x) => /Tigrinya not listed/.test(x))); ok('location and language rank providers from their registered facts only')
assert.equal((await osc.get('/api/provider/referrals')).data.referrals.length, refsBefore); ok('matching never creates or sends a referral')
// Providers keep their own details current; admin registers new organisations into the same directory
assert.equal((await osc.patch('/api/provider/service', { accepting: false, coverage: ['Lideta'] })).status, 204)
const m4 = (await cw.post(`/api/cw/cases/${selam.id}/ai-brief`, { answers: {}, note: 'He hurt my wrist' })).data
assert.ok(m4.matches.notAvailable.some((p) => p.id === 'svc-osc')); ok('provider updates its availability through the existing portal')
assert.equal((await osc.patch('/api/provider/service', { accepting: true, coverage: ['All Addis Ababa'] })).status, 204)
assert.equal((await osc.patch('/api/provider/service', { offers: ['flying'] })).status, 400); ok('provider details are validated')
// The provider page needs service.facts on every response, with unknown values as null (never invented)
const factKeys = ['id', 'name', 'type', 'area', 'offers', 'coverage', 'eligibility', 'acceptsChildren', 'languages', 'accepting', 'capacity']
const oscFacts = (await osc.get('/api/provider/referrals')).data.service.facts
assert.ok(oscFacts && factKeys.every((k) => k in oscFacts) && oscFacts.offers.includes('medical') && oscFacts.accepting === true); ok('provider referrals response includes populated service facts')
const legalFirst = new Client(); await legalFirst.post('/api/auth/login', { username: 'legal', password: 'Mewcha#2026' })
const legalFacts = (await legalFirst.get('/api/provider/referrals')).data.service.facts
assert.ok(legalFacts && factKeys.every((k) => k in legalFacts) && legalFacts.accepting === null && legalFacts.capacity === null); ok('unregistered values come back as null facts, not guessed')
for (const a of ov.alerts.filter((x) => !x.acknowledged)) await cw.post(`/api/cw/alerts/${a.id}/ack`)
assert.equal((await cw.post(`/api/cw/cases/${selam.id}/contacted`)).status, 204)
r = await cw.post(`/api/cw/cases/${selam.id}/grant`, { amount: 3000, method: 'wallet' }); assert.equal(r.status, 200)
assert.equal((await cw.post(`/api/cw/cases/${selam.id}/grant`, { amount: 3000, method: 'wallet' })).status, 400); ok('emergency grant to her wallet; double grant blocked')
assert.equal((await cw.post('/api/cw/cases/M-0136/grant', { amount: 3000, method: 'wallet' })).status, 400); ok('woman with no app account cannot get a wallet grant')
const det = (await cw.get(`/api/cw/cases/${selam.id}`)).data
const req1 = det.recovery.find((x) => x.status === 'pending'); assert.ok(req1 && req1.amount === 10000); ok('caseworker sees the pending recovery request')
assert.equal((await cw.post(`/api/cw/cases/${selam.id}/recovery/${req1.id}`, { decision: 'approved', note: 'Business plan reviewed' })).status, 204)
assert.equal((await cw.post(`/api/cw/cases/${selam.id}/recovery/${req1.id}`, { decision: 'approved' })).status, 400); ok('recovery grant approved by a human, once only')
const cash = (await cw.post('/api/cw/cases/M-0136/grant', { amount: 3000, method: 'cash' })).data; assert.match(cash.code, /^\d{6}$/); ok('cash code issued for woman without account')
assert.equal((await cw.post(`/api/cw/cases/${selam.id}/shelter`, { serviceId: 'sh-juniper' })).status, 204); ok('safe house assigned')
assert.equal((await cw.post(`/api/cw/cases/${selam.id}/referrals`, { serviceId: 'svc-osc', needs: ['health'], urgency: 'high', summary: 'Adult woman with children. Needs a medical check.', consent: false })).status, 400); ok('referral without consent refused')
assert.equal((await cw.post(`/api/cw/cases/${selam.id}/referrals`, { serviceId: 'svc-group', needs: ['psychosocial'], urgency: 'low', summary: 'Adult woman wants a support group.', consent: true })).status, 400); ok('referral to unverified service refused')
r = await cw.post(`/api/cw/cases/${selam.id}/referrals`, { serviceId: 'svc-osc', needs: ['health', 'children'], urgency: 'high', summary: 'Adult woman with children. Needs a medical check for a wrist injury.', consent: true })
assert.equal(r.status, 200); ok('consent-based referral sent')
priv = await (async () => { await phone.post('/api/s/login', { pin: '5678' }); return (await phone.get('/api/s/private')).data })()
assert.equal(priv.wallet.balance, 13000); assert.equal(priv.wallet.entries.length, 2); assert.equal(priv.pathway, 'sheltered'); assert.ok(priv.messages.length >= 3); ok('Fiyda’s wallet shows emergency + recovery grants, safe place and messages')
assert.ok(!JSON.stringify((await phone.get('/api/s/notes')).data).includes('13000')); ok('her ordinary notes never show the assistance wallet')

// Provider
const pr = (await osc.get('/api/provider/referrals')).data
const mine = pr.referrals.find((x) => x.alias === 'Fiyda')
assert.ok(mine && !('encrypted' in mine) && !JSON.stringify(pr).includes('threat')); ok('provider sees only the consented summary')
assert.equal((await osc.post(`/api/provider/referrals/${mine.id}`, { status: 'accepted' })).status, 204)
assert.equal((await osc.post(`/api/provider/referrals/${mine.id}`, { status: 'completed', note: 'Seen today' })).status, 204); ok('provider accepted and completed the referral')
const legal = new Client(); await legal.post('/api/auth/login', { username: 'legal', password: 'Mewcha#2026' })
assert.equal((await legal.post(`/api/provider/referrals/${mine.id}`, { status: 'declined' })).status, 404); ok('another provider cannot touch it')
const d2 = (await cw.get(`/api/cw/cases/${selam.id}`)).data; assert.equal(d2.referrals[0].status, 'completed'); ok('caseworker sees referral completed')

// Teller
const teller = new Client(); await teller.post('/api/auth/login', { username: 'teller', password: 'Mewcha#2026' })
assert.equal((await teller.post('/api/branch/cash/check', { code: cash.code })).data.amount, 3000)
assert.equal((await teller.post('/api/branch/cash/redeem', { code: cash.code })).status, 200)
assert.equal((await teller.post('/api/branch/cash/redeem', { code: cash.code })).status, 409); ok('cash code paid once, second use blocked')
assert.equal((await teller.post('/api/branch/referral', { danger: true, safeTime: null, encrypted: box })).status, 400); ok('branch referral without full name refused')
assert.equal((await teller.post('/api/branch/referral', { alias: 'Fiyda', danger: true, safeTime: null, encrypted: box })).status, 200); ok('branch discreet referral opened with demo full name')

// USSD (real aggregator protocol)
const u = new Client(); const ussd = (text) => u.post('/api/ussd', { sessionId: 'x1', serviceCode: '*889#', phoneNumber: '+251900000001', text }, true)
assert.match((await ussd('')).data, /^CON Calendar service \(simulated\)/)
assert.match((await ussd('3*5678')).data, /Assistance wallet/)
assert.match((await ussd('3*5678*1*1*2')).data, /^END Your request is saved/)
assert.match((await ussd('1')).data, /^END Today: \w+ \d+, 20\d\d/); assert.match((await ussd('3*4321')).data, /^END Your reminders/); ok('USSD (simulated): menu, secret menu, help request, duress')
assert.match((await ussd('9')).data, /ማስታወሻዎቼ/)
assert.match((await ussd('9*3*5678*1*2*3')).data, /ተቀምጧል/); ok('USSD in Amharic')

// Admin
const ad = new Client(); await ad.post('/api/auth/login', { username: 'admin', password: 'Mewcha#2026' })
const imp = (await ad.get('/api/admin/impact')).data
assert.ok(imp.totals.requests >= 6 && imp.referrals.total >= 3 && imp.cashCodes.collected === 1); ok('impact numbers are aggregated')
assert.ok(!JSON.stringify(imp).includes('Fiyda') && !JSON.stringify(imp).includes('Selam')); ok('impact page contains no names')
assert.equal((await ad.patch('/api/admin/services/svc-group', { verified: true })).status, 204); ok('admin verifies a service')
r = await ad.post('/api/admin/services', { name: 'Test Women’s Centre', type: 'psychosocial', area: 'Yeka', details: { offers: ['counselling', 'education'], coverage: ['Yeka'], eligibility: 'Women 18+', acceptsChildren: true, languages: ['Amharic'], accepting: true } })
assert.equal(r.status, 201)
const reg = (await ad.get('/api/admin/services')).data.find((x) => x.id === r.data.id)
assert.ok(reg && reg.verified === 0 && JSON.parse(reg.offers).includes('education') && reg.accepting === 1 && reg.eligibility === 'Women 18+'); ok('provider registration saves matching details, unverified until checked')
const m5 = (await cw.post(`/api/cw/cases/${meron.id}/ai-brief`, { answers: {}, note: 'My daughter needs help with school.' })).data
assert.equal(m5.matches.recommended.length, 0); ok('unverified organisations are never recommended')


// Fund
await anon.post('/api/public/fund/round-up', { on: true })
assert.equal((await anon.post('/api/public/fund/purchase', { merchant: 'Coffee', price: 47 })).data.donation, 3); ok('round-up 47 → 50 donates 3 ETB')

// Temporary emergency host volunteers
const vol = new Client()
const application = { name: 'Test Host', email: 'test.host@example.org', phone: '0911999999', area: 'Bole', generalArea: 'Near the test market',
  accommodationType: 'private_room', privateSpace: true, capacity: 2, acceptsChildren: false, availability: 'immediate',
  household: { adults: 2, children: 0, adultMen: false },
  references: [{ name: 'Ref One', phone: '0900000201', relationship: 'Neighbour' }, { name: 'Ref Two', phone: '0900000202', relationship: 'Colleague' }],
  agreeVerification: true, agreeAccommodationCheck: true, agreeTraining: true, agreeProcedures: true, agreeConfidentiality: true, agreeNoContact: true, agreeTemporary: true }
assert.equal((await vol.post('/api/volunteer/apply', { ...application, agreeNoContact: false })).status, 400)
assert.equal((await vol.post('/api/volunteer/apply', { ...application, agreeTemporary: false })).status, 400); ok('hosting commitments are mandatory')
assert.equal((await vol.post('/api/volunteer/apply', { ...application, references: [application.references[0], application.references[0]] })).status, 400)
assert.equal((await vol.post('/api/volunteer/apply', { ...application, generalArea: 'House 1234' })).status, 400); ok('two different references required; house numbers refused')
const ref = (await vol.post('/api/volunteer/apply', { ...application, status: 'approved', host_status: 'approved' })).data.reference; assert.match(ref, /^V-\d{4}$/)
const hostRow = async () => (await ad.get('/api/admin/volunteers')).data.volunteers.find((x) => x.id === ref)
assert.equal((await hostRow()).status, 'pending'); ok('an application is pending, never approved by submitting')
const hosts = async () => (await cw.get('/api/cw/hosts')).data
assert.ok(!(await hosts()).some((h) => h.id === ref)); ok('caseworker cannot consider an unapproved host')
for (const path of ['/api/cw/overview', '/api/cw/hosts', `/api/cw/cases/${meron.id}`, '/api/provider/referrals', '/api/admin/volunteers', '/api/s/private']) {
  assert.ok([401, 403, 404].includes((await vol.get(path)).status), path)
}
ok('a volunteer can reach no case, host list, referral, survivor or admin data')
const act = (action, note) => ad.post(`/api/admin/volunteers/${ref}/action`, { action, note })
for (const c of [cw, osc, teller, vol]) assert.ok([401, 403].includes((await c.post(`/api/admin/volunteers/${ref}/action`, { action: 'start_review' })).status))
ok('only the programme lead can change approval status')
assert.equal((await act('approve', 'skip')).status, 409)
assert.equal((await act('start_review')).status, 200)
assert.equal((await act('request_verification')).status, 200)
assert.equal((await act('record_verification')).status, 400)
assert.equal((await act('record_verification', 'Demo record of verification (test)')).status, 200)
assert.equal((await hostRow()).status, 'training_required')
const place = { hostId: ref, survivorAgreed: true, people: 1, withChildren: false, suitabilityNote: 'Private room, same sub-city.', transitionPlan: 'Safe house once a bed is free.', reviewInDays: 2 }
const base = `/api/cw/cases/${meron.id}/placements`
assert.equal((await cw.post(base, place)).status, 400); ok('no placement before training is recorded and approval given')
assert.equal((await act('approve', 'Demo record of training (test)')).status, 200); ok('review, verification, training and approval happen in order')
const listed = (await hosts()).find((h) => h.id === ref)
assert.ok(listed && listed.free && listed.capacity === 2 && !/Test Host|0911999999|test\.host|Ref One/.test(JSON.stringify(await hosts()))); ok('caseworker host list has no name, contact or references')
for (const c of [ad, osc, teller, vol]) {
  assert.ok([401, 403].includes((await c.get('/api/cw/hosts')).status))
  assert.ok([401, 403].includes((await c.post(base, place)).status))
}
ok('only a caseworker can list hosts or record a placement')
assert.equal((await cw.post(base, { ...place, survivorAgreed: false })).status, 400); ok('no placement without her agreement')
assert.equal((await cw.post(base, { ...place, people: 3 })).status, 400)
assert.equal((await cw.post(base, { ...place, withChildren: true })).status, 400); ok('capacity and children limits are enforced')
const pid = (await cw.post(base, place)).data.id; assert.ok(pid)
assert.equal((await cw.post(base, place)).status, 400); ok('placement recorded; no second open placement')
const placement = async () => (await cw.get(`/api/cw/cases/${meron.id}`)).data.placements.find((p) => p.id === pid)
assert.equal((await placement()).contact.phone, '0911999999')
const move = (action, extra) => cw.post(`${base}/${pid}`, { action, note: 'Test step note', ...extra })
assert.equal((await move('transition')).status, 400)
assert.equal((await move('start')).status, 204)
assert.equal((await move('review', { reviewInDays: 3 })).status, 204)
assert.equal((await move('transition')).status, 400); ok('no transition before a provider has taken her on')
assert.equal((await cw.post(`/api/cw/cases/${meron.id}/pathway`, { status: 'independent' })).status, 409); ok('case cannot close while she is with a temporary host')
const flat = JSON.stringify((await ad.get('/api/admin/volunteers')).data)
assert.ok(!flat.includes(meron.id) && !/Fiyda|Selam A\.|Tigist B\.|Meron K\.|s-selam/.test(flat)); ok('host admin data shows no case or survivor, even during a placement')
assert.equal((await act('suspend', 'Test suspension')).status, 200)
assert.ok((await placement()).hostSuspended && !(await hosts()).some((h) => h.id === ref)); ok('suspension flags the open placement and removes the host from the list')
assert.equal((await cw.post(`/api/cw/cases/${meron.id}/shelter`, { serviceId: 'sh-acacia' })).status, 204)
assert.equal((await move('transition')).status, 400); ok('a caseworker-recorded safe house is not proof a provider accepted her')
const next = (await cw.post(`/api/cw/cases/${meron.id}/referrals`, { serviceId: 'svc-osc', needs: ['safety'], urgency: 'high', summary: 'Adult woman needing a safe next placement.', consent: true })).data.id
assert.equal((await move('transition')).status, 400)
assert.equal((await osc.post(`/api/provider/referrals/${next}`, { status: 'accepted' })).status, 204)
assert.equal((await move('transition')).status, 204)
assert.equal((await placement()).contact, null); ok('transition recorded; host contact is no longer returned')

await new Client().post('/api/demo/reset') // leave clean demo data behind
console.log(`\nAll ${step} API checks passed.`)
