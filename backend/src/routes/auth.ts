import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { pool } from '../db.js'
import { HttpError } from '../errors.js'
import { requireAuth, signToken } from '../access.js'

export const authRouter = Router()

// compared against when the email is unknown, so response time does not reveal which emails exist
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10)

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false })

const Login = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200) })

authRouter.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = Login.parse(req.body)
  const r = await pool.query(
    `SELECT id, name, role, college_id, student_id, mitra_id, password_hash FROM users WHERE email = $1 AND active`,
    [email],
  )
  const u = r.rows[0]
  const ok = await bcrypt.compare(password, u?.password_hash ?? DUMMY_HASH)
  if (!u || !ok) throw new HttpError(401, 'Wrong email or password')
  res.json({
    token: signToken(u.id),
    user: { id: u.id, name: u.name, role: u.role, collegeId: u.college_id, studentId: u.student_id, mitraId: u.mitra_id },
  })
})

authRouter.get('/me', requireAuth, (req, res) => { res.json({ user: req.user }) })
