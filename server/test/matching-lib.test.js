// Pure unit test, no server needed: node server/test/matching-lib.test.js
import assert from 'node:assert/strict'
import { detailsFromFacts, emptyDetails } from '../../src/lib/matching.js'

const empty = emptyDetails()
assert.deepEqual(detailsFromFacts(undefined), empty); console.log('  ✓ missing facts give the empty form')
assert.deepEqual(detailsFromFacts(null), empty); console.log('  ✓ null facts give the empty form')
assert.deepEqual(detailsFromFacts({}), empty); console.log('  ✓ empty facts invent nothing')
assert.deepEqual(
  detailsFromFacts({ description: 'Free advice', offers: ['legal'], coverage: ['Arada'], eligibility: 'Women', acceptsChildren: true, languages: ['Amharic'], accepting: false }),
  { description: 'Free advice', offers: ['legal'], coverage: ['Arada'], eligibility: 'Women', acceptsChildren: 'yes', languages: ['Amharic'], accepting: 'no' })
console.log('  ✓ populated facts are kept as registered')
assert.deepEqual(detailsFromFacts({ description: null, offers: null, coverage: null, eligibility: null, acceptsChildren: null, languages: null, accepting: null }), empty)
console.log('  ✓ null fields stay "not stated"')
console.log('Matching-lib checks passed.')
