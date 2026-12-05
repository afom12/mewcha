// Host application form rules, no server needed: node server/test/host-form.test.js
// With API=http://host:port it also submits the form's payload to that server (use a scratch database).
import assert from 'node:assert/strict'
import { COMMITMENTS, emptyApplication, normalizePhone, toPayload, validateApplication } from '../../src/lib/hostApplication.js'

const valid = () => ({
  ...emptyApplication(), name: 'Form Test', email: 'form.test@example.org', phone: '+251 911 555 001', area: 'Bole', generalArea: 'Near the test market',
  accommodationType: 'private_room', privateSpace: 'yes', capacity: '2', acceptsChildren: 'no', availability: 'immediate',
  adults: '2', children: '0', adultMen: 'no',
  references: [{ name: 'Ref One', phone: '0900555002', relationship: 'Neighbour' }, { name: 'Ref Two', phone: '911555003', relationship: 'Colleague' }],
  ...Object.fromEntries(COMMITMENTS.map(([k]) => [k, true])),
})
const ids = (f) => validateApplication(f).map((e) => e.id)
const ok = (m) => console.log(`  ✓ ${m}`)

assert.deepEqual(ids(valid()), []); ok('a complete application has no errors')
assert.equal(valid().safeguardingNote + valid().experience, ''); ok('optional fields left empty do not block')

for (const k of ['name', 'email', 'phone', 'area', 'generalArea', 'accommodationType', 'privateSpace', 'capacity', 'acceptsChildren', 'availability', 'adults', 'children', 'adultMen']) {
  assert.deepEqual(ids({ ...valid(), [k]: '' }), [k], k)
}
ok('each missing required field is reported by name')
for (let i = 0; i < 2; i++) for (const k of ['name', 'phone', 'relationship']) {
  const f = valid(); f.references[i][k] = ''
  assert.deepEqual(ids(f), [`ref${i}${k}`])
}
ok('each missing reference field is reported')
assert.equal(COMMITMENTS.length, 7)
for (const [k] of COMMITMENTS) assert.deepEqual(ids({ ...valid(), [k]: false }), [k], k)
ok('each unchecked commitment is reported')

const own = valid(); own.references[0].phone = '0911555001'; assert.deepEqual(ids(own), ['ref0phone'])
const same = valid(); same.references[1].phone = '+251900555002'; assert.deepEqual(ids(same), ['ref1phone']); ok('a reused phone number is explained, in any format')
for (const p of ['+251 911 555 001', '251911555001', '911555001', '0911-555-001']) assert.equal(normalizePhone(p), '0911555001', p)
assert.deepEqual(ids({ ...valid(), phone: '09115550011' }), ['phone']); ok('common phone formats are normalised; extra digits are not silently cut')
for (const [k, v] of [['capacity', '7'], ['capacity', '1.5'], ['adults', '0'], ['children', '-1'], ['email', 'a@b'], ['generalArea', 'House 1234']]) {
  assert.deepEqual(ids({ ...valid(), [k]: v }), [k], `${k}=${v}`)
}
ok('out-of-range values are reported before sending')

if (process.env.API) {
  const send = async (body) => {
    const r = await fetch(`${process.env.API}/api/volunteer/apply`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    return { status: r.status, data: await r.json() }
  }
  const sent = await send(toPayload(valid()))
  assert.equal(sent.status, 201, JSON.stringify(sent.data)); assert.match(sent.data.reference, /^V-\d{4}$/); ok('the form payload is accepted by the API')
  assert.equal((await send(toPayload(valid()))).status, 409); ok('a repeated application is refused by the API')
}
console.log('Host form checks passed.')
