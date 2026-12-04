// Risk triage. The question set is inspired by lethality-risk research
// (e.g. threats to kill, weapons and strangulation are among the strongest
// warning signs). It is a triage aid for caseworkers, not a diagnosis.
// Scoring happens ON the woman's device; only the level leaves it unencrypted,
// so the dashboard can sort cases without reading anyone's answers.

export const QUESTIONS = [
  { id: 'threatToKill', weight: 4, critical: true,
    en: 'Has he threatened to kill you?', am: 'ልገድልሽ ብሎ ዝቶብሽ ያውቃል?' },
  { id: 'weapon', weight: 4, critical: true,
    en: 'Does he have a weapon (gun or knife)?', am: 'የጦር መሳሪያ (ሽጉጥ ወይም ስለት) አለው?' },
  { id: 'choked', weight: 4, critical: true,
    en: 'Has he ever choked or strangled you?', am: 'አንቆሽ ያውቃል?' },
  { id: 'escalating', weight: 2,
    en: 'Is the violence getting worse?', am: 'ጥቃቱ እየባሰ ነው?' },
  { id: 'children', weight: 3,
    en: 'Are your children in danger?', am: 'ልጆችሽ አደጋ ላይ ናቸው?' },
  { id: 'leaveToday', weight: 2,
    en: 'Do you need to leave today?', am: 'ዛሬውኑ መውጣት ያስፈልግሻል?' },
]

export const LEVELS = {
  critical: { label: 'Critical', rank: 4 },
  high: { label: 'High', rank: 3 },
  medium: { label: 'Medium', rank: 2 },
  low: { label: 'Low', rank: 1 },
}

export function scoreRisk(answers) {
  let score = 0
  let criticalFlags = 0
  const reasons = []
  for (const q of QUESTIONS) {
    if (answers[q.id] === true) {
      score += q.weight
      if (q.critical) criticalFlags++
      reasons.push(q.id)
    }
  }
  let level = 'low'
  if (criticalFlags >= 2 || score >= 10) level = 'critical'
  else if (criticalFlags === 1 || score >= 6) level = 'high'
  else if (score >= 3) level = 'medium'
  return { level, score, max: QUESTIONS.reduce((s, q) => s + q.weight, 0), reasons }
}

export const reasonLabel = (id) => QUESTIONS.find((q) => q.id === id)?.en ?? id

export function sortCases(cases) {
  const statusRank = { new: 0, contacted: 1, supported: 2, sheltered: 3, training: 4, independent: 5 }
  return [...cases].sort(
    (a, b) =>
      (statusRank[a.status] >= 4) - (statusRank[b.status] >= 4) ||
      LEVELS[b.risk.level].rank - LEVELS[a.risk.level].rank ||
      b.createdAt - a.createdAt,
  )
}
