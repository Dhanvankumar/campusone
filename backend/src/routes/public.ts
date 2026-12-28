import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db.js'

/**
 * Public routes — no sign-in. Only non-sensitive site information lives here
 * (college and course names). Student, fee, payment and Mitra data stay behind /api/search (staff only).
 */
export const publicRouter = Router()

const Q = z.object({ q: z.string().trim().min(1).max(60) })

const like = (t: string) => `%${t.replace(/[\\%_]/g, (m) => '\\' + m)}%`

publicRouter.get('/search', async (req, res) => {
  const { q } = Q.parse(req.query)
  const tokens = q.split(/\s+/).filter(Boolean).slice(0, 5)

  const cParams: string[] = []
  const cWhere = ['col.active']
  for (const t of tokens) {
    cParams.push(like(t))
    cWhere.push(`(col.name ILIKE $${cParams.length} OR col.short ILIKE $${cParams.length})`)
  }
  const colleges = (await pool.query(
    `SELECT col.id, col.name, col.short FROM colleges col WHERE ${cWhere.join(' AND ')} ORDER BY col.name LIMIT 8`,
    cParams,
  )).rows

  const kParams: string[] = []
  const kWhere = ['col.active']
  for (const t of tokens) {
    kParams.push(like(t))
    kWhere.push(`(c.name ILIKE $${kParams.length} OR col.name ILIKE $${kParams.length} OR col.short ILIKE $${kParams.length})`)
  }
  const courses = (await pool.query(
    `SELECT c.id, c.name, col.name AS "collegeName", col.short AS "collegeShort"
       FROM courses c JOIN colleges col ON col.id = c.college_id
      WHERE ${kWhere.join(' AND ')} ORDER BY c.name LIMIT 12`,
    kParams,
  )).rows

  res.json({ colleges, courses })
})
