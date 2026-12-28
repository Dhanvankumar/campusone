import { Router } from 'express'
import { z } from 'zod'
import { STAFF, collegeFor, listStudents, requireRole } from '../access.js'

export const searchRouter = Router()

const Q = z.object({ q: z.string().trim().min(1).max(100), collegeId: z.coerce.number().int().positive().optional() })

/** Global search (name, father's name, roll no, phone, course, college). Staff only: super admin → all colleges, college staff → own. */
searchRouter.get('/', requireRole(...STAFF), async (req, res) => {
  const { q, collegeId } = Q.parse(req.query)
  const { items } = await listStudents(req.user!, { q, collegeId: collegeFor(req.user!, collegeId), limit: 25 })
  res.json({ items })
})
