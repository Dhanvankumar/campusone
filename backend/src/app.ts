import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { ZodError } from 'zod'
import { config } from './config.js'
import { HttpError } from './errors.js'
import { requireAuth } from './access.js'
import { authRouter } from './routes/auth.js'
import { collegesRouter } from './routes/colleges.js'
import { studentsRouter } from './routes/students.js'
import { paymentsRouter } from './routes/payments.js'
import { mitrasRouter } from './routes/mitras.js'
import { billsRouter } from './routes/bills.js'
import { searchRouter } from './routes/search.js'
import { dashboardRouter } from './routes/dashboard.js'
import { publicRouter } from './routes/public.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({ origin: config.corsOrigins }))
  app.use(express.json({ limit: '100kb' }))

  app.get('/health', (_req, res) => { res.json({ ok: true }) })
  app.use('/api/auth', authRouter)
  app.use('/api/public', publicRouter)

  // everything below needs a signed-in user
  app.use('/api', requireAuth)
  app.use('/api/colleges', collegesRouter)
  app.use('/api/students', studentsRouter)
  app.use('/api/payments', paymentsRouter)
  app.use('/api/mitras', mitrasRouter)
  app.use('/api/bills', billsRouter)
  app.use('/api/search', searchRouter)
  app.use('/api/dashboard', dashboardRouter)

  app.use((_req, res) => { res.status(404).json({ error: 'Not found' }) })

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message })
    if (err instanceof ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: err.issues.map((i) => `${i.path.join('.')}: ${i.message}`) })
    }
    console.error(err)
    res.status(500).json({ error: 'Something went wrong' })
  })
  return app
}
