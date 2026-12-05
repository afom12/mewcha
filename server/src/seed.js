// Synthetic demo data only (hackathon rule: no real survivor information).
// Every organisation and person here is fictional.
import bcrypt from 'bcryptjs'
import { db, migrate, wipe } from './db.js'
import { config } from './config.js'
import { createOrgKey, encryptForOrg, randomId } from './security.js'

export const DEMO = {
  staffPassword: 'Mewcha#2026',
  survivorPhone: '0900000001',
  pins: { normal: '1234', secret: '5678', duress: '4321' },
}

const H = 3600_000
const D = 24 * H

export async function seed({ force = false } = {}) {
  await migrate()
  const existing = await db.execute('SELECT COUNT(*) AS n FROM users')
  if (!force && Number(existing.rows[0].n) > 0) return false
  // Keep phones that were already linked, so a demo reset doesn't force re-activation.
  const linkedDevices = (await db.execute('SELECT * FROM devices')).rows.map((r) => ({ ...r }))
  await wipe()

  const now = Date.now()
  const { publicJwk, wrapped } = await createOrgKey(config.orgKeyPassphrase)
  const pw = await bcrypt.hash(DEMO.staffPassword, 10)
  const stmts = []
  const add = (sql, args) => stmts.push({ sql, args })

  add('INSERT INTO org_keys VALUES (?, ?, ?, ?)', ['org', JSON.stringify(publicJwk), JSON.stringify(wrapped), now])

  const services = [
    ['svc-osc', 'one_stop', 'One-Stop Centre (demo)', 'Lideta', '0111 000 101', '24 hours', null, 1, 'Amharic, Afaan Oromo, English', 'Medical care, psychosocial first aid, police and legal support in one place.'],
    ['svc-legal', 'legal', 'Free Legal Aid Clinic (demo)', 'Arada', '0111 000 202', 'Mon–Fri 8:30–17:00', null, 1, 'Amharic, English', 'Free advice on protection orders, divorce, child custody and reporting, if she chooses.'],
    ['svc-counsel', 'psychosocial', 'Women’s Counselling Centre (demo)', 'Bole', '0111 000 303', 'Mon–Sat 9:00–18:00', null, 1, 'Amharic, Tigrinya, English', 'Free, confidential counselling and support groups.'],
    ['svc-clinic', 'health', 'Health Centre (demo)', 'Kolfe Keranio', '0111 000 404', '24 hours (emergency)', null, 1, 'Amharic, Afaan Oromo', 'Emergency care, injury treatment, emergency contraception, HIV prevention.'],
    ['svc-skills', 'livelihood', 'Skills Training Programme (demo, MoLS)', 'Addis Ababa', '0111 000 505', 'Intake every Monday', 12, 1, 'Amharic', 'Free vocational training (tailoring, food, hairdressing) with job matching.'],
    ['sh-acacia', 'shelter', 'Acacia', 'Bole', null, '24 hours', 4, 1, 'Amharic, English', 'Safe house for women and children. Address shared by phone only.'],
    ['sh-olive', 'shelter', 'Olive', 'Kolfe Keranio', null, '24 hours', 2, 1, 'Amharic, Afaan Oromo', 'Safe house for women and children. Address shared by phone only.'],
    ['sh-juniper', 'shelter', 'Juniper', 'Yeka', null, '24 hours', 5, 1, 'Amharic', 'Safe house for women and children. Address shared by phone only.'],
    ['svc-group', 'psychosocial', 'Community Support Group (demo)', 'Akaki', '0111 000 606', 'Saturdays 10:00', null, 0, 'Amharic', 'Peer support group. Not yet verified by the network.'],
  ]
  // Matching details as each (fictional) organisation registered them. Missing values stay NULL = unknown.
  const matching = {
    'svc-osc': [['medical', 'counselling', 'legal'], ['All Addis Ababa'], 'Women and girls who experienced violence. No ID needed.', 1, 1],
    'svc-legal': [['legal'], ['Arada', 'Lideta', 'Kirkos', 'Addis Ketema'], 'Free for women who cannot pay a lawyer.', 1, null],
    'svc-counsel': [['counselling'], ['Bole', 'Yeka', 'Kirkos'], 'Women 18+. Group and individual sessions.', null, 1],
    'svc-clinic': [['medical'], ['Kolfe Keranio', 'Lideta'], null, 1, 0],
    'svc-skills': [['vocational_training', 'employment'], ['All Addis Ababa'], 'Women 18–45. Intake every Monday.', 1, 1],
    'sh-acacia': [['accommodation'], ['All Addis Ababa'], 'Women, with children under 15.', 1, null],
    'sh-olive': [['accommodation'], ['All Addis Ababa'], 'Women only. Children cannot stay here.', 0, null],
    'sh-juniper': [['accommodation'], ['All Addis Ababa'], null, null, null],
  }
  for (const s of services) {
    const [offers, coverage, eligibility, kids, accepting] = matching[s[0]] ?? [null, null, null, null, null]
    add(`INSERT INTO services (id, type, name, area, phone, hours, capacity, verified, languages, description, offers, coverage, eligibility, accepts_children, accepting)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [...s, offers && JSON.stringify(offers), coverage && JSON.stringify(coverage), eligibility, kids, accepting])
  }

  // Community Support Network: fictional volunteers and opportunities. Organisations are demo names, not partners.
  const vols = [
    ['V-2041', 'Liya M.', 'liya.m@example.org', '0911000201', 'Bole', ['am', 'om', 'en'], ['translator'], 'weekend', 'Professional translator, Amharic and Afaan Oromoo, 6 years. Has translated health leaflets.', 'applied', 2 * H],
    ['V-2038', 'Rahel T.', 'rahel.t@example.org', '0911000202', 'Kirkos', ['am', 'en'], ['digital_literacy', 'job_readiness'], 'weekday_evening', 'IT trainer at a community college. Teaches phone banking and online job applications.', 'under_review', D],
    ['V-2032', 'Selamawit K.', 'selamawit.k@example.org', '0911000203', 'Arada', ['am', 'ti', 'en'], ['career_mentor'], 'flexible', 'HR manager, 10 years. Mentors women returning to work.', 'verified', 3 * D],
    ['V-2027', 'Meseret A.', 'meseret.a@example.org', '0911000204', 'Lideta', ['am'], ['skills_trainer'], 'weekday_day', 'Runs a tailoring workshop and trains apprentices.', 'approved', 9 * D],
  ]
  for (const [id, name, email, phone, area, langs, cats, avail, exp, status, ago] of vols) {
    const trained = ['approved'].includes(status) ? now - ago + D : null
    const verified = ['verified', 'approved'].includes(status)
    add(`INSERT INTO volunteers (id, name, email, phone, area, languages, categories, availability, experience, motivation, status, consent_version,
         verified_by, verification_note, trained_at, decided_by, decision_note, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [id, name, email, phone, area, JSON.stringify(langs), JSON.stringify(cats), avail, exp, '', status, 'v1-2026-12',
      verified ? 'Programme lead' : null, verified ? 'ID and two references checked in person by the partner organisation (demo).' : null,
      trained, status === 'approved' ? 'Programme lead' : null, null, now - ago, now - ago / 2])
  }
  add('INSERT INTO opportunities VALUES (?,?,?,?,?,?,?,?,?,?)', ['O-01', 'Skills Training Programme (demo)', 'Tailoring basics, group class', 'skills_trainer', 'Lideta', 'Tuesdays 9:00–12:00', 2, 'supervised_group', 'open', now - 5 * D])
  add('INSERT INTO opportunities VALUES (?,?,?,?,?,?,?,?,?,?)', ['O-02', 'Mewcha content team', 'Review safety-plan translation (Afaan Oromoo)', 'translator', 'Outside Addis Ababa', 'Remote, 4 hours', 2, 'no_contact', 'open', now - 2 * D])
  add('INSERT INTO opportunities VALUES (?,?,?,?,?,?,?,?,?,?)', ['O-03', 'Women’s Counselling Centre (demo)', 'Phone and job-search skills workshop', 'digital_literacy', 'Bole', 'Saturdays 10:00–12:00', 1, 'supervised_group', 'open', now - D])
  add('INSERT INTO volunteer_assignments VALUES (?,?,?,?,?,?)', ['A-01', 'O-01', 'V-2027', 'active', 'Programme lead', now - 4 * D])

  const users = [
    ['u-hana', 'caseworker', 'Hana T.', 'hana', null, null],
    ['u-osc', 'provider', 'Dr. Meseret (One-Stop Centre)', 'osc', 'svc-osc', null],
    ['u-legal', 'provider', 'Ato Dawit (Legal Aid)', 'legal', 'svc-legal', null],
    ['u-teller', 'teller', 'Service point staff 04', 'teller', null, 'Piassa service point'],
    ['u-admin', 'admin', 'Programme lead', 'admin', null, null],
  ]
  for (const [id, role, name, username, serviceId, branch] of users) {
    add('INSERT INTO users VALUES (?,?,?,?,?,?,?,?)', [id, role, name, username, pw, serviceId, branch, now])
  }

  const [pn, ps, pd] = await Promise.all(Object.values(DEMO.pins).map((p) => bcrypt.hash(p, 10)))
  add(`INSERT INTO survivors (id, name, phone, account_no, pin_normal, pin_secret, pin_duress, balance, wallet_balance)
       VALUES (?,?,?,?,?,?,?,?,?)`, ['s-selam', 'Selam A.', DEMO.survivorPhone, '1000 2345 4417', pn, ps, pd, 2450, 0])
  // Her ordinary notes: what anyone sees behind the normal or danger PIN.
  for (const [text, ago] of [['Church on Sunday, 7:00', 4 * D], ['Electricity bill before the 30th', 3 * D], ['School meeting for Abel, Thursday 2:00', 2 * D], ['Buy teff, oil and onions', D]]) {
    add('INSERT INTO notes VALUES (?,?,?,?)', [randomId('n'), 's-selam', text, now - ago])
  }

  const others = [
    { id: 'M-0139', name: 'Meron K.', channel: 'ussd', ago: 5 * H, status: 'contacted', safe: 'morning', level: 'high', score: 9,
      answers: { threatToKill: true, weapon: false, choked: false, escalating: true, children: true, leaveToday: false }, note: 'Requested help through USSD. Prefers calls before 10 AM.' },
    { id: 'M-0137', name: 'Tigist B.', channel: 'app', ago: 1.2 * D, status: 'sheltered', safe: 'evening', level: 'high', score: 7, shelter: 'sh-olive', grant: 3000,
      answers: { threatToKill: false, weapon: false, choked: false, escalating: true, children: true, leaveToday: true }, note: 'Two children with her. Settled at shelter. Needs a medical check for an injured wrist.' },
    { id: 'M-0136', name: 'Bethlehem G.', channel: 'branch', ago: 2 * D, status: 'new', safe: null, level: 'low', score: 2,
      answers: { escalating: true, leaveToday: false }, note: 'Used the code phrase at the Piassa service point. No bank account and no phone of her own. Will come back on Thursday.' },
    { id: 'M-0131', name: 'Hiwot D.', channel: 'app', ago: 9 * D, status: 'training', safe: 'morning', level: 'low', score: 0, shelter: 'sh-acacia', grant: 3000,
      answers: { threatToKill: false, weapon: false, choked: false, escalating: false, children: false, leaveToday: false }, note: 'Enrolled in tailoring training (MoLS). Asked about divorce and custody options.' },
  ]
  for (const o of others) {
    const encrypted = await encryptForOrg({ answers: o.answers, note: o.note }, publicJwk)
    const t = now - o.ago
    add(`INSERT INTO cases (id, survivor_id, display_name, channel, risk_level, risk_score, risk_max, safe_time, encrypted, status, contacted,
         grant_amount, payout, shelter_service_id, created_at, updated_at, first_action_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [o.id, null, o.name, o.channel, o.level, o.score, 19, o.safe, JSON.stringify(encrypted), o.status, o.status === 'new' ? 0 : 1,
      o.grant ?? null, o.grant ? JSON.stringify({ method: 'cash', ts: t + 2 * H }) : null, o.shelter ?? null, t, t, o.status === 'new' ? null : t + 40 * 60_000])
    add('INSERT INTO case_events (case_id, ts, actor, text) VALUES (?,?,?,?)', [o.id, t, 'system', `Request received via ${o.channel.toUpperCase()}`])
  }
  add(`INSERT INTO referrals VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, ['R-0101', 'M-0137', 'svc-osc', 'Tigist B.', JSON.stringify(['health']), 'high', 'evening',
    'Adult woman with two children, now at a safe house. Needs a medical check for a wrist injury. Prefers a female doctor.', now - D, 'completed', 'Seen and treated. Follow-up in 2 weeks.', 'u-hana', now - D, now - 6 * H])
  add(`INSERT INTO referrals VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, ['R-0102', 'M-0131', 'svc-legal', 'Hiwot D.', JSON.stringify(['legal']), 'medium', 'morning',
    'Adult woman asking about divorce and child custody options. Safe to call mornings.', now - 3 * D, 'accepted', null, 'u-hana', now - 3 * D, now - 2 * D])

  add('INSERT INTO fund VALUES (1, ?, ?, ?)', [125_400, 41, 3120])
  add('INSERT INTO customers VALUES (?,?,?,?)', ['c-dawit', 'Dawit M.', 0, 86])
  add('INSERT INTO audit (ts, actor, role, action) VALUES (?,?,?,?)', [now, 'system', 'system', 'Database seeded with synthetic demo data'])

  for (const d of linkedDevices.filter((x) => x.survivor_id === 's-selam')) {
    add('INSERT INTO devices VALUES (?,?,?)', [d.token_hash, d.survivor_id, d.created_at])
  }
  await db.batch(stmts, 'write')
  return true
}

if (process.argv[1]?.endsWith('seed.js')) {
  seed({ force: true }).then(() => { console.log('Seeded synthetic demo data.'); process.exit(0) })
}
