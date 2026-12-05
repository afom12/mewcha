// Validation and payload for the temporary host application. The rules mirror applySchema in
// server/src/routes/volunteers.js (which still enforces them); this only tells the applicant what to fix.

export const COMMITMENTS = [
  ['agreeVerification', 'I agree to identity and reference verification before approval, including contact with my two references.'],
  ['agreeAccommodationCheck', 'I agree to an in-person safety check of the accommodation.'],
  ['agreeTraining', 'I will complete safeguarding training before hosting.'],
  ['agreeProcedures', 'I will follow caseworker instructions and the organisation’s safeguarding procedures.'],
  ['agreeConfidentiality', 'I will maintain confidentiality.'],
  ['agreeNoContact', 'I will never independently contact, identify, photograph or publish information about a woman hosted through Mewcha.'],
  ['agreeTemporary', 'I understand that hosting is temporary, subject to review and to an agreed transition plan.'],
]

const REF = { name: '', phone: '', relationship: '' }
export const emptyApplication = () => ({
  name: '', email: '', phone: '', area: '', generalArea: '', accommodationType: '', privateSpace: '', capacity: '', acceptsChildren: '',
  availability: '', adults: '', children: '', adultMen: '', safeguardingNote: '', experience: '', references: [{ ...REF }, { ...REF }],
  ...Object.fromEntries(COMMITMENTS.map(([k]) => [k, false])),
})

// Accepts the ways Ethiopian mobile numbers are usually typed (+251 9…, 251…, 9…, 09…) and returns 0XXXXXXXXX.
// Anything else is returned as typed digits, so it is reported as an error instead of being silently cut.
export function normalizePhone(value) {
  const d = String(value).replace(/\D/g, '')
  if (/^251[79]\d{8}$/.test(d)) return `0${d.slice(3)}`
  if (/^2510\d{9}$/.test(d)) return d.slice(3)
  if (/^[79]\d{8}$/.test(d)) return `0${d}`
  return d
}

// Same pattern the server's validator (zod) uses.
const EMAIL = /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/
const PHONE = /^0\d{9}$/
const short = (v) => v.trim().length < 2
const whole = (v, min, max) => v !== '' && Number.isInteger(Number(v)) && Number(v) >= min && Number(v) <= max

// Returns a list of { id, label, message } in page order. An empty list means the form can be sent.
export function validateApplication(f) {
  const errors = []
  const check = (bad, id, label, message) => { if (bad) errors.push({ id, label, message }) }
  const phoneError = (value) => (!value.trim() ? 'Enter a phone number.' : !PHONE.test(normalizePhone(value)) ? 'Use 10 digits starting with 0, for example 0911 000 000 (+251 also works).' : '')

  check(short(f.name), 'name', 'Full name', 'Enter your full name.')
  check(!EMAIL.test(f.email.trim()), 'email', 'Email', 'Enter an email address like name@example.org.')
  check(phoneError(f.phone), 'phone', 'Your phone', phoneError(f.phone))
  check(!f.area, 'area', 'Sub-city', 'Choose your sub-city.')
  check(short(f.generalArea), 'generalArea', 'General area', 'Name a neighbourhood or landmark.')
  check(/\d{3,}/.test(f.generalArea), 'generalArea', 'General area', 'Remove the house or phone number. A neighbourhood or landmark is enough.')

  check(!f.accommodationType, 'accommodationType', 'Accommodation type', 'Choose the type of accommodation.')
  check(!f.privateSpace, 'privateSpace', 'Private and suitable', 'Answer yes or no.')
  check(!whole(f.capacity, 1, 6), 'capacity', 'How many can stay', 'Enter a whole number from 1 to 6.')
  check(!f.acceptsChildren, 'acceptsChildren', 'Children', 'Answer yes or no.')
  check(!f.availability, 'availability', 'Availability', 'Choose when you can host.')

  check(!whole(f.adults, 1, 15), 'adults', 'Adults living there', 'Enter a whole number from 1 to 15, including you.')
  check(!whole(f.children, 0, 15), 'children', 'Children living there', 'Enter a whole number from 0 to 15. Use 0 if none.')
  check(!f.adultMen, 'adultMen', 'Adult men in the home', 'Answer yes or no.')

  const own = normalizePhone(f.phone)
  f.references.forEach((r, i) => {
    const n = `Reference ${i + 1}`
    check(short(r.name), `ref${i}name`, `${n} name`, 'Enter their name.')
    const phone = normalizePhone(r.phone)
    const clash = phone && phone === own ? 'This is your own number. A reference needs their own.'
      : i === 1 && phone && phone === normalizePhone(f.references[0].phone) ? 'Same number as reference 1. Give two different people.' : ''
    const message = phoneError(r.phone) || clash
    check(message, `ref${i}phone`, `${n} phone`, message)
    check(short(r.relationship), `ref${i}relationship`, `${n}: how they know you`, 'For example: neighbour or colleague.')
  })

  for (const [key, text] of COMMITMENTS) check(f[key] !== true, key, `Commitment: ${text}`, 'This commitment is required.')
  return errors
}

// The request body the API already expects.
export function toPayload(f) {
  const { adults, children, adultMen, ...rest } = f
  return {
    ...rest,
    email: f.email.trim(),
    phone: normalizePhone(f.phone),
    references: f.references.map((r) => ({ ...r, phone: normalizePhone(r.phone) })),
    privateSpace: f.privateSpace === 'yes', acceptsChildren: f.acceptsChildren === 'yes', capacity: Number(f.capacity),
    household: { adults: Number(adults), children: Number(children), adultMen: adultMen === 'yes' },
  }
}
