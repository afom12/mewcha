// Provider matching. Deterministic rules only.
//  1. supportNeeds(): needs come ONLY from what is documented (her answers, her note, her own requests).
//     Each need carries the evidence it came from. Nothing is guessed.
//  2. matchProviders(): filters and ranks the REGISTERED, VERIFIED directory. Provider facts come only
//     from what the organisation registered; anything not registered is reported as "unknown", never assumed.
// AI may phrase the brief, but never adds needs, providers or availability. The caseworker decides.

export const NEED_LABEL = {
  accommodation: 'Accommodation', medical: 'Medical assistance', counselling: 'Counselling', legal: 'Legal support',
  vocational_training: 'Vocational training', education: 'Education', employment: 'Employment',
}
export const NEED_CATEGORIES = Object.keys(NEED_LABEL)

// What each service type offers when the organisation has not listed its services itself.
export const DEFAULT_OFFERS = {
  one_stop: ['medical', 'counselling', 'legal'], legal: ['legal'], psychosocial: ['counselling'], health: ['medical'],
  shelter: ['accommodation'], livelihood: ['vocational_training', 'employment'],
}

// Need -> the referral form's existing need tags.
export const NEED_TO_REFERRAL = {
  medical: 'health', counselling: 'psychosocial', legal: 'legal', accommodation: 'safety',
  vocational_training: 'livelihood', employment: 'livelihood', education: 'livelihood',
}

const NOTE_RULES = [
  ['medical', /\b(injur\w*|hurt|wrist|pain|bleed\w*|bruis\w*|pregnan\w*|hospital|doctor|clinic)\b/i],
  ['legal', /\b(divorce|custody|court|law|lawyer|legal|protection order|police report|rights)\b/i],
  ['counselling', /\b(counsel\w*|scared|afraid|can'?t sleep|nightmares?|depress\w*|panic|trauma\w*)\b/i],
  ['accommodation', /\b(nowhere to (go|stay)|place to stay|shelter|leave (home|him|the house)|kicked (me )?out|homeless)\b/i],
  ['vocational_training', /\b(skills?|training|learn a trade|tailor\w*|hairdress\w*|course)\b/i],
  ['education', /\b(school|education|study|studies|exam)\b/i],
  ['employment', /\b(job|work|income|earn|business|employ\w*)\b/i],
]
const PURPOSE_NEED = { rent: 'accommodation', school: 'education', business: 'employment', training: 'vocational_training' }

export function supportNeeds({ answers = {}, note = '', recovery = [] }) {
  const found = new Map()
  const add = (need, evidence) => { if (!found.has(need)) found.set(need, []); if (!found.get(need).includes(evidence)) found.get(need).push(evidence) }
  if (answers.leaveToday === true) add('accommodation', 'She answered yes: needs to leave today')
  if (answers.choked === true) add('medical', 'She answered yes: was choked or strangled (medical check advised)')
  for (const [need, re] of NOTE_RULES) {
    const m = note.match(re)
    if (m) add(need, `Her note mentions “${m[0]}”`)
  }
  for (const g of recovery) {
    const need = PURPOSE_NEED[g.purpose]
    if (need) add(need, `She requested recovery support for ${g.purpose === 'school' ? 'school costs' : g.purpose}`)
  }
  return NEED_CATEGORIES.filter((n) => found.has(n)).map((n) => ({ need: n, label: NEED_LABEL[n], evidence: found.get(n) }))
}

const parseList = (v) => {
  if (v == null || v === '') return null
  try { const x = JSON.parse(v); return Array.isArray(x) ? x : null } catch { return String(v).split(',').map((s) => s.trim()).filter(Boolean) }
}

// Facts the caseworker sees for every provider. null means "not registered" (unknown).
export function providerFacts(s) {
  return {
    id: s.id, name: s.name, type: s.type, area: s.area, hours: s.hours, phone: s.phone, description: s.description,
    offers: parseList(s.offers) ?? DEFAULT_OFFERS[s.type] ?? [],
    offersSource: s.offers ? 'registered' : 'type default',
    coverage: parseList(s.coverage),
    eligibility: s.eligibility || null,
    acceptsChildren: s.accepts_children == null ? null : !!s.accepts_children,
    languages: parseList(s.languages),
    accepting: s.type === 'shelter' ? (s.capacity == null ? null : s.capacity > 0) : (s.accepting == null ? null : !!s.accepting),
    capacity: s.capacity,
  }
}

const covers = (coverage, area) => coverage.some((c) => c === area || /^all addis/i.test(c) || /^nationwide$/i.test(c))

// services: rows from the existing services table. ctx: what the case documents plus optional caseworker filters.
export function matchProviders(needs, services, { children = false, area = '', language = '' } = {}) {
  const wanted = needs.map((n) => n.need)
  const recommended = []
  const notAvailable = []
  for (const row of services) {
    if (!row.verified) continue // only verified organisations can receive referrals
    const p = providerFacts(row)
    const matching = p.offers.filter((o) => wanted.includes(o))
    if (!matching.length) continue

    const reasons = [`Offers ${matching.map((m) => NEED_LABEL[m].toLowerCase()).join(', ')}`]
    const unknown = []
    const blocked = []
    let score = matching.length * 10

    if (p.accepting === true) { score += 5; reasons.push(p.type === 'shelter' ? `${p.capacity} place${p.capacity === 1 ? '' : 's'} free` : 'Accepting referrals') }
    else if (p.accepting === false) blocked.push(p.type === 'shelter' ? 'Full: no free places' : 'Not accepting referrals right now')
    else { score += 1; unknown.push('Referral availability not registered: call before referring') }

    if (children) {
      if (p.acceptsChildren === true) { score += 2; reasons.push('Accepts women with children') }
      else if (p.acceptsChildren === false) blocked.push('Does not accept women with children (her case includes children)')
      else unknown.push('Not registered whether children are accepted')
    }
    if (area) {
      if (!p.coverage) unknown.push('Service area not registered')
      else if (covers(p.coverage, area)) { score += 3; reasons.push(`Covers ${area}`) }
      else { score -= 5; unknown.push(`Registered coverage does not include ${area}`) }
    }
    if (language) {
      if (!p.languages) unknown.push('Languages not registered')
      else if (p.languages.some((l) => l.toLowerCase().startsWith(language.toLowerCase().slice(0, 5)))) { score += 2; reasons.push(`Speaks ${language}`) }
      else { score -= 3; unknown.push(`${language} not listed in its languages`) }
    }

    const entry = { ...p, matching, matchingLabels: matching.map((m) => NEED_LABEL[m]), reasons, unknown, blocked, score }
    if (blocked.length) notAvailable.push(entry)
    else recommended.push(entry)
  }
  recommended.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
  const covered = new Set(recommended.flatMap((r) => r.matching))
  const unmet = needs.filter((n) => !covered.has(n.need)).map((n) => ({ need: n.need, label: n.label }))
  return { recommended, notAvailable, unmet }
}
