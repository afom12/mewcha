import { volunteerPublicRoutes, volunteerAdminRoutes } from './routes/volunteers.js'
import express from 'express'
import 'express-async-errors' // async route errors go to the error handler instead of crashing
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { config } from './config.js'
import { seed, DEMO } from './seed.js'
import { sseHandler, publish } from './events.js'
import survivorRoutes from './routes/survivor.js'
import caseworkerRoutes from './routes/caseworker.js'
import publicRoutes from './routes/public.js'
import { authRouter, providerRouter, branchRouter, adminRouter } from './routes/staff.js'

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', 1)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:'], fontSrc: ["'self'", 'data:'], connectSrc: ["'self'"], frameAncestors: ["'self'"],
    },
  },
  referrerPolicy: { policy: 'no-referrer' },
}))
app.use(express.json({ limit: '64kb' }))
app.use(express.urlencoded({ extended: false, limit: '16kb' }))
app.use(cookieParser())
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next() })

app.get('/api/health', (req, res) => res.json({ ok: true, ai: config.geminiKey ? 'gemini' : 'offline', demo: config.demoMode }))
app.get('/api/events', sseHandler)
app.use('/api/auth', authRouter)
app.use('/api/s', survivorRoutes)
app.use('/api/cw', caseworkerRoutes)
app.use('/api/provider', providerRouter)
app.use('/api/branch', branchRouter)
app.use('/api/volunteer', volunteerPublicRoutes)
app.use('/api/admin/volunteers', volunteerAdminRoutes)
app.use('/api/admin', adminRouter)
app.use('/api/public', publicRoutes)
app.post('/api/ussd', (req, res, next) => { req.url = '/ussd'; publicRoutes(req, res, next) })

if (config.demoMode) {
  app.get('/api/demo/info', (req, res) => res.json({ ...DEMO, keyPassphrase: config.orgKeyPassphrase }))
  app.post('/api/demo/reset', async (req, res) => {
    await seed({ force: true })
    res.clearCookie('mw_s', { path: '/' })
    publish('cases', 'alerts', 'fund', 'referrals', 'services', 'survivor', 'reset')
    res.status(204).end()
  })
}

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }))
app.use((err, req, res, _next) => {
  console.error(err)
  res.status(500).json({ error: 'Something went wrong' })
})

// In production the server also serves the built web app.
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist')
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { index: false, maxAge: '1h' }))
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')))
}

process.on('unhandledRejection', (e) => console.error('Unhandled:', e))

await seed()
app.listen(config.port, () => {
  console.log(`Mewcha API on http://localhost:${config.port}  (AI: ${config.geminiKey ? 'Gemini' : 'offline engine'}, demo mode: ${config.demoMode})`)
})
