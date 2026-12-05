// Adds the demo shelter staff accounts to an EXISTING demo database. Only inserts what is missing:
// no reset, no reseed, no password change. New databases get these accounts from the seed.
//   npm --prefix server run accounts:shelters
import bcrypt from 'bcryptjs'
import { migrate, one, run } from './db.js'
import { config } from './config.js'
import { DEMO, SHELTER_USERS } from './seed.js'

if (!config.demoMode) throw new Error('Demo accounts can only be added in demo mode')
await migrate()
const hash = await bcrypt.hash(DEMO.staffPassword, 10)
for (const [id, name, username, serviceId] of SHELTER_USERS) {
  const service = await one(`SELECT id FROM services WHERE id = ? AND type = 'shelter'`, [serviceId])
  const taken = await one('SELECT id FROM users WHERE username = ? OR id = ?', [username, id])
  if (!service || taken) { console.log(`skipped ${username}: ${taken ? 'already exists' : 'shelter not found'}`); continue }
  await run('INSERT INTO users VALUES (?,?,?,?,?,?,?,?)', [id, 'provider', name, username, hash, serviceId, null, Date.now()])
  console.log(`added ${username} for ${serviceId}`)
}
process.exit(0)
