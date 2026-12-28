import { Router } from 'express'
import { z } from 'zod'
import { pool, tx } from '../db.js'
import { collegeFor, requireRole } from '../access.js'
import { conflict } from '../errors.js'

export const collegesRouter = Router()

collegesRouter.get('/', async (req, res) => {
  const u = req.user!
  const only = u.role === 'super_admin' ? null : u.collegeId
  const colleges = (await pool.query(
    `SELECT id, name, short, active FROM colleges WHERE ($1::int IS NULL OR id = $1) ORDER BY id`, [only],
  )).rows
  const courses = (await pool.query(
    `SELECT id, college_id AS "collegeId", name, fee FROM courses WHERE ($1::int IS NULL OR college_id = $1) ORDER BY college_id, id`, [only],
  )).rows
  res.json({ colleges, courses })
})

const NewCollege = z.object({
  name: z.string().trim().min(2).max(120),
  short: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,6}$/, '2–6 letters or digits'),
  courses: z.array(z.object({ name: z.string().trim().min(1).max(80), fee: z.number().int().min(0).max(10_000_000) })).max(50).default([]),
})

// Only the foundation (super admin) adds colleges.
collegesRouter.post('/', requireRole('super_admin'), async (req, res) => {
  const b = NewCollege.parse(req.body)
  const id = await tx(async (c) => {
    const dup = await c.query(`SELECT 1 FROM colleges WHERE short = $1`, [b.short])
    if (dup.rows[0]) throw conflict('That short code is already used')
    const r = await c.query(`INSERT INTO colleges (name, short) VALUES ($1,$2) RETURNING id`, [b.name, b.short])
    for (const k of b.courses) await c.query(`INSERT INTO courses (college_id, name, fee) VALUES ($1,$2,$3)`, [r.rows[0].id, k.name, k.fee])
    return r.rows[0].id as number
  })
  res.status(201).json({ id })
})

const NewCourse = z.object({
  collegeId: z.number().int().positive().optional(),
  name: z.string().trim().min(1).max(80),
  fee: z.number().int().min(0).max(10_000_000),
})

collegesRouter.post('/courses', requireRole('super_admin', 'admin'), async (req, res) => {
  const b = NewCourse.parse(req.body)
  const collegeId = collegeFor(req.user!, b.collegeId)
  if (!collegeId) throw conflict('collegeId is required')
  const r = await pool.query(
    `INSERT INTO courses (college_id, name, fee) VALUES ($1,$2,$3) ON CONFLICT (college_id, name) DO NOTHING RETURNING id`,
    [collegeId, b.name, b.fee],
  )
  if (!r.rows[0]) throw conflict('This course already exists')
  res.status(201).json({ id: r.rows[0].id })
})
