import { Router } from 'express'
import { pool } from '../db.js'
import { STAFF, collegeFor, requireRole } from '../access.js'

export const dashboardRouter = Router()

dashboardRouter.get('/', requireRole(...STAFF), async (req, res) => {
  const college = collegeFor(req.user!, req.query.collegeId ? Number(req.query.collegeId) : null)
  const t = (await pool.query(
    `SELECT COUNT(*)::int AS students,
            COALESCE(SUM(c.fee), 0)::int AS "totalFee",
            COALESCE(SUM(p.paid), 0)::int AS collected,
            COUNT(*) FILTER (WHERE c.fee > 0 AND COALESCE(p.paid,0) >= c.fee)::int AS "fullyPaid"
     FROM students s JOIN courses c ON c.id = s.course_id
     LEFT JOIN (SELECT student_id, SUM(amount) AS paid FROM payments GROUP BY student_id) p ON p.student_id = s.id
     WHERE ($1::int IS NULL OR s.college_id = $1)`, [college],
  )).rows[0]
  const recent = (await pool.query(
    `SELECT p.id, p.receipt_no AS "receiptNo", p.amount, p.method, p.paid_on AS "paidOn", s.name AS "studentName"
     FROM payments p JOIN students s ON s.id = p.student_id
     WHERE ($1::int IS NULL OR p.college_id = $1) ORDER BY p.paid_on DESC, p.id DESC LIMIT 5`, [college],
  )).rows
  const bills = (await pool.query(
    `SELECT COALESCE(SUM(total) FILTER (WHERE status = 'unpaid'), 0)::int AS "unpaidCommission"
     FROM bills WHERE ($1::int IS NULL OR college_id = $1)`, [college],
  )).rows[0]
  res.json({ ...t, due: Math.max(t.totalFee - t.collected, 0), ...bills, recent })
})
