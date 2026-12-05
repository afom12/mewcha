// Labels for provider matching (mirrors server/src/matching.js).
export const NEED_LABEL = {
  accommodation: 'Accommodation', medical: 'Medical assistance', counselling: 'Counselling', legal: 'Legal support',
  vocational_training: 'Vocational training', education: 'Education', employment: 'Employment',
}
// Need -> the referral form's existing need tags.
export const NEED_TO_REFERRAL = {
  medical: 'health', counselling: 'psychosocial', legal: 'legal', accommodation: 'safety',
  vocational_training: 'livelihood', employment: 'livelihood', education: 'livelihood',
}
export const AREAS = ['Addis Ketema', 'Akaki Kality', 'Arada', 'Bole', 'Gullele', 'Kirkos', 'Kolfe Keranio', 'Lemi Kura', 'Lideta', 'Nifas Silk-Lafto', 'Yeka']
export const LANGUAGES = ['Amharic', 'Afaan Oromo', 'Tigrinya', 'English', 'Somali']

// Three states, always shown explicitly: yes / no / not registered.
export function tri(value, yes, no) {
  if (value === true) return { text: yes, tone: 'text-forest-700' }
  if (value === false) return { text: no, tone: 'text-danger-700' }
  return { text: 'Not registered (unknown)', tone: 'text-gold-600' }
}

// Matching details an organisation registers. Each yes/no field also allows "not stated",
// which caseworkers see as unknown, never as confirmed.
const toTri = (v) => (v === true ? 'yes' : v === false ? 'no' : '')
const fromTri = (v) => (v === 'yes' ? true : v === 'no' ? false : null)

export function emptyDetails() {
  return { description: '', offers: [], coverage: [], eligibility: '', acceptsChildren: '', languages: [], accepting: '' }
}
// Missing facts (null/undefined) give the empty form: nothing is invented, every field stays "not stated".
export function detailsFromFacts(facts) {
  const f = facts ?? {}
  return {
    description: f.description ?? '', offers: f.offers ?? [], coverage: f.coverage ?? [], eligibility: f.eligibility ?? '',
    acceptsChildren: toTri(f.acceptsChildren), languages: f.languages ?? [], accepting: toTri(f.accepting),
  }
}
export function detailsToBody(d) {
  return {
    description: d.description, offers: d.offers, coverage: d.coverage.length ? d.coverage : null, eligibility: d.eligibility || null,
    acceptsChildren: fromTri(d.acceptsChildren), languages: d.languages.length ? d.languages : null, accepting: fromTri(d.accepting),
  }
}

