// Public endpoints: organisation public key, round-up fund, and the USSD gateway.
import { Router } from 'express'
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

// ---------- USSD gateway ----------
// Standard aggregator protocol (e.g. Africa's Talking): POST sessionId, serviceCode, phoneNumber, text.
// "text" holds every input so far joined by "*". Reply with "CON ..." to continue or "END ..." to finish.
// Plug a real short code into this endpoint to go live on any phone.
const MENU = 'CON Enat Bank\n1. Balance\n2. Send money\n3. Savings goals\n4. Airtime'

r.post('/ussd', rateLimit({ windowMs: 60_000, limit: 120 }), async (req, res) => {
  res.type('text/plain')
  const phone = String(req.body?.phoneNumber ?? '').replace(/^\+251/, '0')
  const text = String(req.body?.text ?? '')
  const parts = text === '' ? [] : text.split('*')
  const s = await one('SELECT * FROM survivors WHERE phone = ?', [phone])
  if (!s) return res.send('END This service is not available for your number.')
  if (parts.length === 0) return res.send(MENU)
  const [choice, pin, ...rest] = parts
  if (choice === '2' || choice === '4') return res.send('END This service is available in the full app.')
  if (choice !== '1' && choice !== '3') return res.send('END Invalid choice.')
  if (pin === undefined) return res.send('CON Enter your PIN:')
  if (s.locked_until && s.locked_until > Date.now()) return res.send('END Too many attempts. Try later.')
  const mode = await identifyPin(s, pin)
  if (!mode) {
    await run('UPDATE survivors SET failed_attempts = failed_attempts + 1 WHERE id = ?', [s.id])
    return res.send('END Incorrect PIN.')
  }
  if (mode === 'duress' && rest.length === 0) {
    await transaction((tx) => raiseAlert(tx, { survivorId: s.id, name: s.name, channel: 'duress',
      detail: 'Danger PIN used on USSD (basic phone). She may be with the abuser now. Do not call.' }))
    publish('cases', 'alerts')
  }
  // Normal and danger PIN see the same ordinary screens.
  if (choice === '1' || mode !== 'secret') {
    if (choice === '1') return res.send(`END Balance: ${s.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB\nThank you for banking with us.`)
    const goals = await all('SELECT name, amount, target FROM goals WHERE survivor_id = ?', [s.id])
    return res.send(`END Savings goals:\n${goals.map((g) => `${g.name}: ${g.amount}/${g.target}`).join('\n')}`)
  }
  const [action, urgency, time] = rest
  if (action === undefined) return res.send(`CON ${s.pot_name}: ${s.pot_amount.toLocaleString()} ETB\n1. Add 100 ETB\n2. Request help\n0. Exit`)
  if (action === '1') {
    if (s.balance < 100) return res.send('END Insufficient balance.')
    await transaction(async (tx) => {
      await tx.run('UPDATE survivors SET balance = balance - 100, pot_amount = pot_amount + 100 WHERE id = ?', [s.id])
      await tx.run('INSERT INTO transactions VALUES (?,?,?,?,?,?)', [randomId('t'), s.id, `${s.pot_name} savings`, -100, 1, Date.now()])
      await tx.run('INSERT INTO transactions VALUES (?,?,?,?,?,?)', [randomId('t'), s.id, `Added to ${s.pot_name}`, 100, 0, Date.now()])
    })
    publish('survivor')
    return res.send(`END 100 ETB added to ${s.pot_name}.\nThank you.`)
  }
  if (action !== '2') return res.send('END Goodbye.')
  if (urgency === undefined) return res.send('CON Do you need help today?\n1. Yes, urgent\n2. Call me back later')
  if (time === undefined) return res.send('CON Best time to call you?\n1. Morning\n2. Afternoon\n3. Evening')

  const urgent = urgency === '1'
  const safeTime = { 1: 'morning', 2: 'afternoon', 3: 'evening' }[time] ?? 'afternoon'
  const k = await one('SELECT public_jwk FROM org_keys WHERE id = ?', ['org'])
  // USSD text passes through the telecom and this server, so it is encrypted immediately on arrival.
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
    await message(tx, s.id, 'Request received by basic phone. A helper will call at the time you chose.')
  })
  await audit('system', 'system', 'USSD help request stored (encrypted)')
  publish('cases', 'survivor')
  return res.send('END Your request is saved.\nThank you for banking with us.')
})

export default r
