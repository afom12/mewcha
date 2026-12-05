// AI features with strict guardrails, built for "do no harm":
//  1. Caseworker brief: summarises a case the caseworker has ALREADY decrypted on her device.
//     It never decides risk, credibility, money or shelter. A human approves everything.
//  2. Survivor help guide: answers ONLY from approved knowledge + the verified service directory.
// Uses Google Gemini when GEMINI_API_KEY is set; otherwise (or on any error) a deterministic
// offline engine produces the same structure, so the system never breaks.
import { config } from './config.js'
import { retrieve } from './knowledge.js'
import { SERVICE_TYPE_LABEL } from './ops.js'

const Q = {
  threatToKill: 'threatened to kill her', weapon: 'has access to a weapon', choked: 'has choked or strangled her',
  escalating: 'violence is getting worse', children: 'children are in danger', leaveToday: 'she needs to leave today',
}

async function gemini(system, user, timeoutMs = 12_000) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.geminiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
      }),
    })
    if (!r.ok) throw new Error(`Gemini ${r.status}`)
    const j = await r.json()
    return JSON.parse(j.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}')
  } finally {
    clearTimeout(t)
  }
}

// ---------- 1. Caseworker brief ----------
const BRIEF_SYSTEM = `You assist trained GBV caseworkers in Ethiopia, following survivor-centred, do-no-harm principles.
Write a short case brief from the information given. Rules:
- Never judge whether the survivor is believable. Never predict risk or assign a risk level; the caseworker already has one.
- Never decide money, shelter or reporting. Only suggest options for the human caseworker.
- Never suggest contacting the abuser, mediation with the abuser, or police reporting unless she asked for it.
- If a silent danger alert exists, the first step must be: do not call her; follow the safety plan.
- referralSummary must contain only what a service provider needs (needs, children, language, safe contact time). No names, no risk answers, no abuser details.
- callOpeningAm: one short, calm Amharic greeting that does not mention violence or help, and lets her say she cannot talk.
- Do not list support needs or name organisations: needs and provider matches are computed separately from documented facts.
Return JSON: {"summary": string (2-3 sentences, English), "keySignals": string[], "suggestedSteps": string[] (max 4),
"referralSummary": string (max 300 chars), "callOpeningAm": string}`

export async function caseBrief(input) {
  if (config.geminiKey) {
    try {
      const out = await gemini(BRIEF_SYSTEM, JSON.stringify(input))
      if (out?.summary && Array.isArray(out.suggestedSteps)) return { ...clampBrief(out), engine: 'gemini' }
    } catch { /* fall through to offline */ }
  }
  return { ...offlineBrief(input), engine: 'offline' }
}

function clampBrief(o) {
  return {
    summary: String(o.summary).slice(0, 600),
    keySignals: (o.keySignals ?? []).slice(0, 6).map(String),
    suggestedSteps: o.suggestedSteps.slice(0, 4).map(String),
    referralSummary: String(o.referralSummary ?? '').slice(0, 300),
    callOpeningAm: String(o.callOpeningAm ?? '').slice(0, 200),
  }
}

export function offlineBrief({ answers = {}, note = '', channel, status, safeTime, hasAlert, grant, shelter, referrals = [] }) {
  const yes = Object.entries(answers).filter(([, v]) => v === true).map(([k]) => Q[k]).filter(Boolean)
  const critical = ['threatToKill', 'weapon', 'choked'].filter((k) => answers[k] === true)
  const via = { app: 'the survivor app', ussd: 'a basic phone (USSD)', branch: 'a partner service point', duress: 'the danger PIN', hold: 'hold-for-help' }[channel] ?? channel
  const summary = [
    `Request came through ${via}.`,
    yes.length ? `She reported that ${yes.join(', ')}.` : 'No detailed answers yet.',
    note ? `Her note: "${note.slice(0, 160)}"` : '',
  ].filter(Boolean).join(' ')

  const keySignals = []
  if (hasAlert) keySignals.push('A silent danger alert was raised: she may be with the abuser.')
  if (critical.length >= 2) keySignals.push('Two or more severe warning signs (threats to kill, weapon, strangulation).')
  else if (critical.length === 1) keySignals.push(`Severe warning sign: ${Q[critical[0]]}.`)
  if (answers.children) keySignals.push('Children are affected: plan for them too.')
  if (!safeTime) keySignals.push('No safe phone: do not call. Wait for her to make contact.')

  const steps = []
  if (hasAlert) steps.push('Do not call her now. Follow the safety plan and wait for a safe contact.')
  else if (status === 'new' && safeTime) steps.push(`Make the safe call in the ${safeTime}, using a neutral reason for the call.`)
  if (!grant) steps.push(safeTime ? 'Consider an emergency grant; ask which payout is safest for her.' : 'Consider a voucher-code grant she can collect at a service point (no account needed).')
  if (!shelter && (answers.leaveToday || critical.length)) steps.push('Check safe-house availability today.')
  if (!referrals.some((r) => r.type === 'health') && (answers.choked || /injur|hurt|wrist|pain/i.test(note))) steps.push('Offer a health referral (with her consent).')
  if (!referrals.some((r) => r.type === 'legal') && /divorce|custody|court|law/i.test(note)) steps.push('Offer a legal aid referral (with her consent).')
  if (steps.length < 4) steps.push('Agree on next contact time and update her path.')

  const needs = []
  if (answers.choked || /injur|hurt|wrist|pain/i.test(note)) needs.push('medical check')
  if (answers.children) needs.push('support for children')
  if (/divorce|custody|court|law/i.test(note)) needs.push('legal advice')
  const referralSummary = `Adult woman${answers.children ? ' with children' : ''}. ${needs.length ? `Needs: ${needs.join(', ')}.` : 'Needs: to be agreed with her.'} ${safeTime ? `Safe to contact in the ${safeTime}.` : 'No safe phone: coordinate through the caseworker.'}`.trim()

  return {
    summary,
    keySignals,
    suggestedSteps: steps.slice(0, 4),
    referralSummary: referralSummary.slice(0, 300),
    callOpeningAm: 'ሰላም፣ ደህና ነሽ? አሁን ለመነጋገር ይመችሻል? ካልተመቸሽ "አይ" ብቻ በዪ።',
  }
}

// ---------- 2. Survivor help guide ----------
const GUIDE_SYSTEM = `You are a calm, kind help guide inside a hidden safety feature, for women in Ethiopia experiencing violence.
Answer ONLY using the SOURCES provided. If the sources do not answer, say you are not sure and suggest asking her helper with the "I need help" button.
Never give legal or medical advice beyond the sources. Never tell her to confront the abuser. Never blame her.
Answer in the language requested (am = Amharic, en = English), in 2-4 short sentences.
Return JSON: {"answer": string, "sourceIds": string[]}`

export async function guide(question, lang, services) {
  const { items, services: svc } = retrieve(question, services)
  const sources = [
    ...items.map((i) => ({ id: i.id, kind: 'info', title: i[lang].title, text: i[lang].text })),
    ...svc.map((s) => ({ id: s.id, kind: 'service', title: s.name, text: s.description, type: SERVICE_TYPE_LABEL[s.type], area: s.area, phone: s.phone, hours: s.hours })),
  ]
  if (config.geminiKey) {
    try {
      const out = await gemini(GUIDE_SYSTEM, JSON.stringify({ lang, question: question.slice(0, 500), SOURCES: sources }))
      if (out?.answer) {
        const used = sources.filter((s) => (out.sourceIds ?? []).includes(s.id))
        return { answer: String(out.answer).slice(0, 700), sources: used.length ? used : sources, engine: 'gemini' }
      }
    } catch { /* offline below */ }
  }
  const first = sources[0]
  const extra = sources.find((s) => s.kind === 'service')
  const answer = lang === 'am'
    ? `${first.text}${extra ? ` በአቅራቢያ፦ ${extra.title}፣ ${extra.area}።` : ''}`
    : `${first.text}${extra ? ` Nearby: ${extra.title}, ${extra.area}.` : ''}`
  return { answer, sources, engine: 'offline' }
}
