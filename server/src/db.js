import { createClient } from '@libsql/client'
import { config } from './config.js'

export const db = createClient({ url: config.databaseUrl, authToken: config.databaseToken })

export async function all(sql, args = []) {
  const r = await db.execute({ sql, args })
  return r.rows.map((row) => ({ ...row }))
}
export async function one(sql, args = []) {
  const rows = await all(sql, args)
  return rows[0] ?? null
}
export async function run(sql, args = []) {
  return db.execute({ sql, args })
}

// Run several statements atomically. fn receives a tx with the same helpers.
export async function transaction(fn) {
  const tx = await db.transaction('write')
  const h = {
    all: async (sql, args = []) => (await tx.execute({ sql, args })).rows.map((r) => ({ ...r })),
    one: async (sql, args = []) => ((await tx.execute({ sql, args })).rows.map((r) => ({ ...r }))[0] ?? null),
    run: (sql, args = []) => tx.execute({ sql, args }),
  }
  try {
    const result = await fn(h)
    await tx.commit()
    return result
  } catch (e) {
    await tx.rollback()
    throw e
  } finally {
    tx.close()
  }
}

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS org_keys (
  id TEXT PRIMARY KEY, public_jwk TEXT NOT NULL, wrapped_private TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, role TEXT NOT NULL CHECK (role IN ('caseworker','provider','teller','admin')),
  name TEXT NOT NULL, username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
  service_id TEXT, branch TEXT, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS survivors (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT UNIQUE NOT NULL, account_no TEXT NOT NULL,
  pin_normal TEXT NOT NULL, pin_secret TEXT NOT NULL, pin_duress TEXT NOT NULL,
  balance REAL NOT NULL DEFAULT 0, wallet_balance REAL NOT NULL DEFAULT 0,
  safety_plan_seen INTEGER NOT NULL DEFAULT 0, failed_attempts INTEGER NOT NULL DEFAULT 0, locked_until INTEGER
);
CREATE TABLE IF NOT EXISTS devices (
  token_hash TEXT PRIMARY KEY, survivor_id TEXT NOT NULL REFERENCES survivors(id), created_at INTEGER NOT NULL
);
-- Ordinary private notes of the cover app (a calendar). Real, editable, nothing invented.
CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY, survivor_id TEXT NOT NULL, text TEXT NOT NULL, ts INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS wallet_entries (
  id TEXT PRIMARY KEY, survivor_id TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('emergency','recovery')),
  amount REAL NOT NULL, label TEXT NOT NULL, ts INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS grant_requests (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL, survivor_id TEXT NOT NULL, purpose TEXT NOT NULL, amount REAL NOT NULL,
  note TEXT, status TEXT NOT NULL DEFAULT 'pending', decided_by TEXT, decision_note TEXT,
  created_at INTEGER NOT NULL, decided_at INTEGER
);
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY, survivor_id TEXT NOT NULL, text TEXT NOT NULL, ts INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS cases (
  id TEXT PRIMARY KEY, survivor_id TEXT, display_name TEXT NOT NULL, channel TEXT NOT NULL,
  risk_level TEXT NOT NULL, risk_score INTEGER, risk_max INTEGER, safe_time TEXT,
  encrypted TEXT, status TEXT NOT NULL DEFAULT 'new', contacted INTEGER NOT NULL DEFAULT 0,
  grant_amount REAL, payout TEXT, shelter_service_id TEXT,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, first_action_at INTEGER
);
CREATE TABLE IF NOT EXISTS case_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT, case_id TEXT NOT NULL, ts INTEGER NOT NULL, actor TEXT NOT NULL, text TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL, channel TEXT NOT NULL, detail TEXT NOT NULL,
  ts INTEGER NOT NULL, acknowledged INTEGER NOT NULL DEFAULT 0, ack_by TEXT
);
CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY, type TEXT NOT NULL, name TEXT NOT NULL, area TEXT NOT NULL, phone TEXT,
  hours TEXT, capacity INTEGER, verified INTEGER NOT NULL DEFAULT 0, languages TEXT, description TEXT,
  -- Matching details the organisation registers itself. NULL means "not registered" and is shown as unknown.
  offers TEXT, coverage TEXT, eligibility TEXT, accepts_children INTEGER, accepting INTEGER
);
CREATE TABLE IF NOT EXISTS referrals (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL, service_id TEXT NOT NULL, alias TEXT NOT NULL,
  needs TEXT NOT NULL, urgency TEXT NOT NULL, safe_time TEXT, summary TEXT NOT NULL,
  consent_at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'sent', outcome_note TEXT,
  created_by TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
  -- status: proposed (not shared) -> sent -> accepted -> completed, or declined / consent_declined / withdrawn / cancelled.
  consent_channel TEXT, sent_at INTEGER, accepted_at INTEGER, completed_at INTEGER
);
-- Survivor-safe progress: codes and timestamps only, never free text.
CREATE TABLE IF NOT EXISTS case_progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT, case_id TEXT NOT NULL, ts INTEGER NOT NULL, kind TEXT NOT NULL, ref_id TEXT
);
-- "Please update me" / "I need help sooner" from her private area, on her existing case.
CREATE TABLE IF NOT EXISTS survivor_requests (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('update','sooner','withdrawal')),
  created_at INTEGER NOT NULL, seen_at INTEGER, seen_by TEXT
);
CREATE TABLE IF NOT EXISTS cash_codes (
  id TEXT PRIMARY KEY, code_hash TEXT UNIQUE NOT NULL, case_id TEXT NOT NULL, amount REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
  paid_at INTEGER, branch TEXT, teller TEXT
);
CREATE TABLE IF NOT EXISTS fund (
  id INTEGER PRIMARY KEY CHECK (id = 1), total REAL NOT NULL, helped INTEGER NOT NULL, donors INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS donations (
  id TEXT PRIMARY KEY, merchant TEXT NOT NULL, price REAL NOT NULL, donation REAL NOT NULL, ts INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, round_up INTEGER NOT NULL DEFAULT 0, month_total REAL NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, actor TEXT NOT NULL, role TEXT NOT NULL, action TEXT NOT NULL
);
-- Volunteers (temporary emergency hosts). No column here links to a survivor, case, referral or shelter.
CREATE TABLE IF NOT EXISTS volunteers (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, phone TEXT NOT NULL UNIQUE,
  area TEXT NOT NULL, languages TEXT NOT NULL, categories TEXT NOT NULL, availability TEXT NOT NULL,
  experience TEXT NOT NULL, motivation TEXT,
  status TEXT NOT NULL CHECK (status IN ('applied','under_review','verified','trained','approved','rejected','suspended')),
  consent_version TEXT NOT NULL, verified_by TEXT, verification_note TEXT, trained_at INTEGER,
  decided_by TEXT, decision_note TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
  -- Temporary emergency hosting. host_status NULL = not a host application. No exact address is stored.
  host_status TEXT, general_area TEXT, accommodation_type TEXT, private_space INTEGER, capacity INTEGER,
  accepts_children INTEGER, household TEXT, safeguarding_note TEXT, host_references TEXT
);
-- The only link between a host and a case. Created by a caseworker, readable only through the caseworker API.
CREATE TABLE IF NOT EXISTS host_placements (
  id TEXT PRIMARY KEY, case_id TEXT NOT NULL, volunteer_id TEXT NOT NULL REFERENCES volunteers(id),
  status TEXT NOT NULL CHECK (status IN ('planned','active','transitioned','ended')), people INTEGER NOT NULL,
  suitability_note TEXT NOT NULL, transition_plan TEXT NOT NULL, review_at INTEGER NOT NULL, consent_at INTEGER NOT NULL,
  last_note TEXT, created_by TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS opportunities (
  id TEXT PRIMARY KEY, org TEXT NOT NULL, title TEXT NOT NULL, category TEXT NOT NULL, area TEXT NOT NULL,
  schedule TEXT NOT NULL, slots INTEGER NOT NULL, contact_level TEXT NOT NULL CHECK (contact_level IN ('no_contact','supervised_group')),
  status TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS volunteer_assignments (
  id TEXT PRIMARY KEY, opportunity_id TEXT NOT NULL REFERENCES opportunities(id), volunteer_id TEXT NOT NULL REFERENCES volunteers(id),
  status TEXT NOT NULL, assigned_by TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_cases_survivor ON cases(survivor_id);
CREATE INDEX IF NOT EXISTS idx_events_case ON case_events(case_id);
CREATE INDEX IF NOT EXISTS idx_referrals_service ON referrals(service_id);
CREATE INDEX IF NOT EXISTS idx_referrals_case ON referrals(case_id);
`

// Children before parents, so foreign keys are never violated.
const TABLES = ['case_progress', 'survivor_requests', 'host_placements', 'volunteer_assignments', 'opportunities', 'volunteers', 'devices', 'notes', 'messages', 'wallet_entries', 'grant_requests', 'case_events', 'alerts', 'referrals', 'cash_codes', 'cases',
  'survivors', 'users', 'services', 'org_keys', 'fund', 'donations', 'customers', 'audit']

// Columns added after SCHEMA_VERSION 5. Added in place, so existing data is kept (no version bump, no rebuild).
const ADDED_COLUMNS = {
  referrals: { consent_channel: 'TEXT', sent_at: 'INTEGER', accepted_at: 'INTEGER', completed_at: 'INTEGER' },
  volunteers: { host_status: 'TEXT', general_area: 'TEXT', accommodation_type: 'TEXT', private_space: 'INTEGER', capacity: 'INTEGER',
    accepts_children: 'INTEGER', household: 'TEXT', safeguarding_note: 'TEXT', host_references: 'TEXT' },
}
async function addMissingColumns() {
  for (const [table, columns] of Object.entries(ADDED_COLUMNS)) {
    const have = new Set((await db.execute(`PRAGMA table_info(${table})`)).rows.map((r) => r.name))
    for (const [name, type] of Object.entries(columns)) {
      if (!have.has(name)) await db.execute(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`)
    }
  }
}

// Bump when the schema changes: an older local database is rebuilt (it only ever holds demo data).
const SCHEMA_VERSION = 5

export async function migrate() {
  const v = Number((await db.execute('PRAGMA user_version')).rows[0].user_version)
  if (v !== SCHEMA_VERSION) {
    await db.execute('PRAGMA foreign_keys = OFF')
    for (const t of [...TABLES, 'transactions', 'goals']) await db.execute(`DROP TABLE IF EXISTS ${t}`)
    await db.execute('PRAGMA foreign_keys = ON')
  }
  const statements = SCHEMA.split(';').map((s) => s.trim()).filter(Boolean)
  await db.batch(statements, 'write')
  await addMissingColumns()
  if (v !== SCHEMA_VERSION) await db.execute(`PRAGMA user_version = ${SCHEMA_VERSION}`)
}

export async function wipe() {
  await db.batch(TABLES.map((t) => `DELETE FROM ${t}`), 'write')
}
