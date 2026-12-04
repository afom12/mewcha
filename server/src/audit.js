import { run } from './db.js'

// Accountability: every sensitive action is logged with who did it. Never the case content.
export function audit(actor, role, action, tx) {
  const sql = 'INSERT INTO audit (ts, actor, role, action) VALUES (?, ?, ?, ?)'
  const args = [Date.now(), actor, role, action]
  return tx ? tx.run(sql, args) : run(sql, args)
}
