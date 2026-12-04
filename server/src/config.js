import 'dotenv/config'
import crypto from 'node:crypto'

const isProd = process.env.NODE_ENV === 'production'

export const config = {
  port: Number(process.env.PORT ?? 8787),
  isProd,
  // libSQL: a local file by default (works offline). Use a Turso URL + token in production.
  databaseUrl: process.env.DATABASE_URL ?? 'file:mewcha.db',
  databaseToken: process.env.DATABASE_AUTH_TOKEN,
  // Never hard-code secrets in production. A random secret is generated if missing (dev only).
  jwtSecret: process.env.JWT_SECRET ?? (isProd ? null : crypto.randomBytes(32).toString('hex')),
  geminiKey: process.env.GEMINI_API_KEY ?? '',
  geminiModel: process.env.GEMINI_MODEL ?? 'gemini-2.0-flash',
  // Demo mode enables the reset endpoint and seeds synthetic data. Turn OFF for any real pilot.
  demoMode: (process.env.DEMO_MODE ?? 'true') === 'true',
  orgKeyPassphrase: process.env.ORG_KEY_PASSPHRASE ?? 'mewcha-demo-key',
}

if (!config.jwtSecret) throw new Error('JWT_SECRET must be set in production')
