import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db.js'
import { STAFF, requireRole, type AuthUser } from '../access.js'
import { conflict, forbidden, notFound } from '../errors.js'

export const billsRouter = Router()
const Id = z.coerce.number().int().positive()

/** Loads a bill if this user may see it (staff: own college, Mitra: own bills), else 404. */
async function visibleBill(u: AuthUser, id: number) {
  if (u.role === 'student') throw forbidden()
  const params: unknown[] = [id]
  let cond = 'b.id = $1'
  if (u.role === 'mitra') { params.push(u.mitraId); cond += ' AND b.mitra_id = $2' }
  else if (u.role !== 'super_admin') { params.push(u.collegeId); cond += ' AND b.college_id = $2' }
  const r = await pool.query(
    `SELECT b.id, b.bill_no AS "billNo", b.total, b.status, b.created_at AS "createdAt", b.paid_at AS "paidAt",
            b.mitra_id AS "mitraId", m.name AS "mitraName", m.phone AS "mitraPhone",
            m.commission_type AS "commissionType", m.commission_value AS "commissionValue",
            b.college_id AS "collegeId", col.name AS "collegeName"
     FROM bills b JOIN mitras m ON m.id = b.mitra_id JOIN colleges col ON col.id = b.college_id WHERE ${cond}`, params,
  )
  if (!r.rows[0]) throw notFound('Bill not found')
  return r.rows[0]
}

billsRouter.get('/:id', async (req, res) => {
  const bill = await visibleBill(req.user!, Id.parse(req.params.id))
  const lines = (await pool.query(
    `SELECT l.student_id AS "studentId", s.name, s.roll_no AS "rollNo", c.name AS "courseName", l.paid, l.amount
     FROM bill_lines l JOIN students s ON s.id = l.student_id JOIN courses c ON c.id = s.course_id
     WHERE l.bill_id = $1 ORDER BY s.roll_no`, [bill.id],
  )).rows
  res.json({ bill, lines })
})

billsRouter.post('/:id/pay', requireRole(...STAFF), async (req, res) => {
  const bill = await visibleBill(req.user!, Id.parse(req.params.id))
  if (bill.status === 'paid') throw conflict('Bill is already marked paid')
  await pool.query(`UPDATE bills SET status = 'paid', paid_at = now() WHERE id = $1`, [bill.id])
  res.json({ ok: true })
})
