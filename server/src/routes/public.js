// Public endpoints: organisation public key, round-up fund, and the USSD gateway.
import { Router } from 'express'
import { gregToEth, gregToJdn, jdnToEth, upcomingHolidays, MONTHS } from '../ethiopic.js'
import { z } from 'zod'
import rateLimit from 'express-rate-limit'
import { all, one, run, transaction } from '../db.js'
import { randomId, encryptForOrg } from '../security.js'
import { identifyPin } from './survivor.js'
import { raiseAlert, openCaseFor, event, message } from '../ops.js'
import { publish } from '../events.js'
import { audit } from '../audit.js'

const r = Router()

r.get('/org-key', async (req, res) => {
  const k = await one('SELECT public_jwk FROM org_keys WHERE id = ?', ['org'])
  res.json({ publicJwk: JSON.parse(k.public_jwk) })
})

// ---------- Community round-up fund (demo customer) ----------
r.get('/fund', async (req, res) => {
  const fund = await one('SELECT total, helped, donors FROM fund WHERE id = 1')
  const customer = await one('SELECT name, round_up AS roundUp, month_total AS month FROM customers WHERE id = ?', ['c-dawit'])
  const recent = await all('SELECT * FROM donations ORDER BY ts DESC LIMIT 6')
  res.json({ ...fund, customer: { ...customer, roundUp: !!customer.roundUp }, recent })
})

r.post('/fund/round-up', async (req, res) => {
  const on = z.boolean().safeParse(req.body?.on)
  if (!on.success) return res.status(400).end()
  await transaction(async (tx) => {
    const c = await tx.one('SELECT round_up FROM customers WHERE id = ?', ['c-dawit'])
    await tx.run('UPDATE customers SET round_up = ? WHERE id = ?', [on.data ? 1 : 0, 'c-dawit'])
    if (on.data && !c.round_up) await tx.run('UPDATE fund SET donors = donors + 1 WHERE id = 1')
    if (!on.data && c.round_up) await tx.run('UPDATE fund SET donors = donors - 1 WHERE id = 1')
  })
  publish('fund')
  res.status(204).end()
})

r.post('/fund/purchase', rateLimit({ windowMs: 60_000, limit: 60 }), async (req, res) => {
  const body = z.object({ merchant: z.string().max(40), price: z.number().int().positive().max(100_000) }).safeParse(req.body)
  if (!body.success) return res.status(400).end()
  const donation = await transaction(async (tx) => {
    const c = await tx.one('SELECT round_up FROM customers WHERE id = ?', ['c-dawit'])
    const d = c.round_up ? (Math.ceil(body.data.price / 5) * 5 - body.data.price) : 0
    if (d > 0) {
      await tx.run('UPDATE fund SET total = total + ? WHERE id = 1', [d])
      await tx.run('UPDATE customers SET month_total = month_total + ? WHERE id = ?', [d, 'c-dawit'])
    }
    await tx.run('INSERT INTO donations VALUES (?,?,?,?,?)', [randomId('p'), body.data.merchant, body.data.price, d, Date.now()])
    return d
  })
  publish('fund')
  res.json({ donation })
})

// ---------- USSD (simulated) ----------
// SIMULATION: no telecom integration. The endpoint follows the request format USSD aggregators use
// (POST sessionId, serviceCode, phoneNumber, text; reply "CON ..." to continue or "END ..." to finish),
// so a real short code could be connected in a later phase. "text" holds every input so far, joined by "*".
// The USSD cover is an ordinary calendar service: today's date, the next holiday, and PIN-locked reminders.
const T = {
  en: {
    menu: 'CON Calendar service (simulated)\n1. Today\'s date\n2. Next holiday\n3. My reminders\n9. አማርኛ',
    pin: 'CON Enter your PIN:', wrong: 'END Incorrect PIN.', locked: 'END Too many attempts. Try later.',
    invalid: 'END Invalid choice.', notFor: 'END This service is not available for your number.',
    today: (d) => `END Today: ${d}`, holiday: (h) => `END Next holiday: ${h}`,
    reminders: (n) => `END Your reminders:\n${n || 'No reminders yet.'}`,
    secret: (w) => `CON Assistance wallet: ${w} ETB\n1. Request help\n0. Exit`, bye: 'END Goodbye.',
    urgency: 'CON Do you need help today?\n1. Yes, urgent\n2. Call me back later',
    time: 'CON Best time to call you?\n1. Morning\n2. Afternoon\n3. Evening',
    saved: 'END Your request is saved.\nThank you.',
  },
  am: {
    menu: 'CON የቀን መቁጠሪያ አገልግሎት\n1. የዛሬ ቀን\n2. ቀጣይ በዓል\n3. ማስታወሻዎቼ',
    pin: 'CON ፒንዎን ያስገቡ፦', wrong: 'END የተሳሳተ ፒን።', locked: 'END ብዙ ሙከራ ተደርጓል። ቆይተው ይሞክሩ።',
    invalid: 'END የተሳሳተ ምርጫ።', notFor: 'END ይህ አገልግሎት ለቁጥርዎ አይገኝም።',
    today: (d) => `END ዛሬ፦ ${d}`, holiday: (h) => `END ቀጣይ በዓል፦ ${h}`,
    reminders: (n) => `END ማስታወሻዎችሽ፦\n${n || 'እስካሁን ማስታወሻ የለም።'}`,
    secret: (w) => `CON የድጋፍ ቦርሳ፦ ${w} ብር\n1. እርዳታ ጠይቂ\n0. ውጪ`, bye: 'END ደህና ሁኚ።',
    urgency: 'CON ዛሬ እርዳታ ያስፈልግሻል?\n1. አዎ፣ አስቸኳይ\n2. በኋላ ደውሉልኝ',
    time: 'CON ለመደወል አመቺ ሰዓት?\n1. ጠዋት\n2. ከሰዓት\n3. ማታ',
    saved: 'END ጥያቄሽ ተቀምጧል።\nእናመሰግናለን።',
  },
}

function ethDateText(lang) {
  const now = new Date()
  const e = gregToEth(now)
  return `${MONTHS[lang][e.m - 1]} ${e.d}, ${e.y}`
}
function nextHolidayText(lang) {
  const now = new Date()
  const [h] = upcomingHolidays(gregToJdn(now.getFullYear(), now.getMonth() + 1, now.getDate()), 1, lang)
  if (!h) return '-'
  const e = jdnToEth(h.jdn)
  return `${h.name}, ${MONTHS[lang][e.m - 1]} ${e.d}`
}

r.post('/ussd', rateLimit({ windowMs: 60_000, limit: 120 }), async (req, res) => {
  res.type('text/plain')
  const phone = String(req.body?.phoneNumber ?? '').replace(/^\+251/, '0')
  const text = String(req.body?.text ?? '')
  let parts = text === '' ? [] : text.split('*')
  let lang = 'en'
  if (parts[0] === '9') { lang = 'am'; parts = parts.slice(1) }
  const t = T[lang]
  const s = await one('SELECT * FROM survivors WHERE phone = ?', [phone])
  if (!s) return res.send(t.notFor)
  if (parts.length === 0) return res.send(t.menu)
  const [choice, pin, ...rest] = parts
  if (choice === '1') return res.send(t.today(ethDateText(lang)))
  if (choice === '2') return res.send(t.holiday(nextHolidayText(lang)))
  if (choice !== '3') return res.send(t.invalid)
  if (pin === undefined) return res.send(t.pin)
  if (s.locked_until && s.locked_until > Date.now()) return res.send(t.locked)
  const mode = await identifyPin(s, pin)
  if (!mode) {
    await run('UPDATE survivors SET failed_attempts = failed_attempts + 1 WHERE id = ?', [s.id])
    return res.send(t.wrong)
  }
  if (mode === 'duress' && rest.length === 0) {
    await transaction((tx) => raiseAlert(tx, { survivorId: s.id, name: s.name, channel: 'duress',
      detail: 'Danger PIN used on USSD (basic phone). She may be with the abuser now. Do not call.' }))
    publish('cases', 'alerts')
  }
  // Normal and danger PIN see the same ordinary screens.
  if (mode !== 'secret') {
    const notes = await all('SELECT text FROM notes WHERE survivor_id = ? ORDER BY ts DESC LIMIT 3', [s.id])
    return res.send(t.reminders(notes.map((n) => `- ${n.text}`).join('\n')))
  }
  const [action, urgency, time] = rest
  if (action === undefined) return res.send(t.secret(s.wallet_balance.toLocaleString()))
  if (action !== '1') return res.send(t.bye)
  if (urgency === undefined) return res.send(t.urgency)
  if (time === undefined) return res.send(t.time)

  const urgent = urgency === '1'
  const safeTime = { 1: 'morning', 2: 'afternoon', 3: 'evening' }[time] ?? 'afternoon'
  const k = await one('SELECT public_jwk FROM org_keys WHERE id = ?', ['org'])
  // USSD text passes through the network and this server, so it is encrypted immediately on arrival.
  const encrypted = await encryptForOrg({ answers: { leaveToday: urgent },
    note: urgent ? 'Urgent request from a basic phone (USSD).' : 'Asked for a call-back from a basic phone (USSD).' }, JSON.parse(k.public_jwk))
  await transaction(async (tx) => {
    const existing = await openCaseFor(tx, s.id)
    const now = Date.now()
    if (existing) {
      await tx.run('UPDATE cases SET safe_time = ?, encrypted = ?, updated_at = ? WHERE id = ?', [safeTime, JSON.stringify(encrypted), now, existing.id])
      await event(tx, existing.id, 'system', 'Help request updated via USSD')
    } else {
      const id = randomId('M-')
      await tx.run(`INSERT INTO cases (id, survivor_id, display_name, channel, risk_level, safe_time, encrypted, status, created_at, updated_at)
                    VALUES (?,?,?,?,?,?,?, 'new', ?, ?)`, [id, s.id, s.name, 'ussd', urgent ? 'high' : 'medium', safeTime, JSON.stringify(encrypted), now, now])
      await event(tx, id, 'system', `Help request received via USSD (priority: ${urgent ? 'high' : 'medium'})`)
    }
    await message(tx, s.id, 'Request received by basic phone. A helper will call at the time you chose.', 'በተራ ስልክ የላክሽው ጥያቄ ደርሷል። ረዳትሽ በመረጥሽው ሰዓት ይደውላል።')
  })
  await audit('system', 'system', 'USSD help request stored (encrypted)')
  publish('cases', 'survivor')
  return res.send(t.saved)
})

export default r
