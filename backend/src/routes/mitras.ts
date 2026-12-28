import { Router } from 'express'
import { z } from 'zod'
import { pool, tx } from '../db.js'
import { collegeFor, listStudents, requireRole, STAFF, type AuthUser } from '../access.js'
import { badRequest, conflict, forbidden, notFound } from '../errors.js'
import { commissionFor, generateBill } from '../services.js'

export const mitrasRouter = Router()
const Id = z.coerce.number().int().positive()

/* eslint-disable @typescript-eslint/no-explicit-any */
const toMitra = (r: any) => ({
  id: r.id, name: r.name, phone: r.phone,
  commissionType: r.commission_type as 'percent' | 'fixed', commissionValue: r.commission_value as number,
  collegeIds: r.college_ids as number[],
})

const MITRA_SQL = `
  SELECT m.id, m.name, m.phone, m.commission_type, m.commission_value,
         COALESCE(array_agg(mc.college_id ORDER BY mc.college_id) FILTER (WHERE mc.college_id IS NOT NULL), '{}') AS college_ids
  FROM mitras m LEFT JOIN mitra_colleges mc ON mc.mitra_id = m.id`

/** The Mitra row if this user may see it, else 404. */
async function visibleMitra(user: AuthUser, id: number) {
  const params: unknown[] = [id]
  let cond = 'm.id = $1'
  if (user.role === 'mitra') { params.push(user.mitraId); cond += ` AND m.id = $2` }
  else if (user.role === 'admin' || user.role === 'accountant') {
    params.push(user.collegeId)
    cond += ` AND EXISTS (SELECT 1 FROM mitra_colleges x WHERE x.mitra_id = m.id AND x.college_id = $2)`
  } else if (user.role === 'student') throw forbidden()
  const r = await pool.query(`${MITRA_SQL} WHERE ${cond} GROUP BY m.id`, params)
  if (!r.rows[0]) throw notFound('Mitra not found')
  return toMitra(r.rows[0])
}

mitrasRouter.get('/', async (req, res) => {
  const u = req.user!
  if (u.role === 'student') throw forbidden()
  const params: unknown[] = []
  let cond = 'TRUE'
  if (u.role === 'mitra') { params.push(u.mitraId); cond = 'm.id = $1' }
  else if (u.role !== 'super_admin') {
    params.push(u.collegeId)
    cond = `EXISTS (SELECT 1 FROM mitra_colleges x WHERE x.mitra_id = m.id AND x.college_id = $1)`
  }
  const r = await pool.query(`${MITRA_SQL} WHERE ${cond} GROUP BY m.id ORDER BY m.name`, params)
  res.json({ items: r.rows.map(toMitra) })
})

const NewMitra = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^[0-9+\- ]{8,15}$/, 'Enter a valid phone number'),
  commissionType: z.enum(['percent', 'fixed']),
  commissionValue: z.number().int().min(0).max(10_000_000),
  collegeIds: z.array(z.number().int().positive()).min(1).max(50),
}).refine((b) => b.commissionType !== 'percent' || b.commissionValue <= 100, { message: 'Percent cannot be more than 100', path: ['commissionValue'] })

mitrasRouter.post('/', requireRole('super_admin', 'admin'), async (req, res) => {
  const b = NewMitra.parse(req.body)
  const u = req.user!
  const colleges = u.role === 'super_admin' ? [...new Set(b.collegeIds)] : [u.collegeId!]
  const id = await tx(async (c) => {
    const ok = await c.query(`SELECT COUNT(*)::int AS n FROM colleges WHERE id = ANY($1::int[])`, [colleges])
    if (ok.rows[0].n !== colleges.length) throw badRequest('Unknown college')
    const r = await c.query(
      `INSERT INTO mitras (name, phone, commission_type, commission_value) VALUES ($1,$2,$3,$4) RETURNING id`,
      [b.name, b.phone, b.commissionType, b.commissionValue],
    )
    for (const cid of colleges) await c.query(`INSERT INTO mitra_colleges (mitra_id, college_id) VALUES ($1,$2)`, [r.rows[0].id, cid])
    return r.rows[0].id as number
  })
  res.status(201).json(await visibleMitra(u, id))
})

mitrasRouter.get('/:id', async (req, res) => {
  const u = req.user!
  const mitra = await visibleMitra(u, Id.parse(req.params.id))
  const { items } = await listStudents(u, { mitraId: mitra.id, limit: 200 })
  const admissions = items.map((s) => ({
    ...s,
    commission: commissionFor(mitra.commissionType, mitra.commissionValue, s.paid),
    billable: s.paid > 0 && s.billId === null,
  }))
  const unbilled = admissions.filter((a) => a.billable)
  // a college admin / accountant sees only their college's bills; a Mitra sees their own
  const bills = (await pool.query(
    `SELECT b.id, b.bill_no AS "billNo", b.college_id AS "collegeId", b.total, b.status, b.created_at AS "createdAt"
     FROM bills b WHERE b.mitra_id = $1 AND ($2::int IS NULL OR b.college_id = $2) ORDER BY b.id DESC`,
    [mitra.id, u.role === 'admin' || u.role === 'accountant' ? u.collegeId : null],
  )).rows
  res.json({
    mitra, admissions, bills,
    unbilledCount: unbilled.length,
    unbilledAmount: unbilled.reduce((s, a) => s + a.commission, 0),
  })
})

const GenBill = z.object({ collegeId: Id.optional() })

/** Raise a commission bill for one college. Super admin must say which college. */
mitrasRouter.post('/:id/bills', requireRole(...STAFF), async (req, res) => {
  const u = req.user!
  const { collegeId: asked } = GenBill.parse(req.body ?? {})
  const collegeId = collegeFor(u, asked)
  if (!collegeId) throw badRequest('collegeId is required')
  const mitra = await visibleMitra(u, Id.parse(req.params.id))
  if (!mitra.collegeIds.includes(collegeId)) throw conflict('This Mitra does not work with that college')
  const billId = await tx((c) => generateBill(c, mitra.id, collegeId))
  res.status(201).json({ billId })
})
