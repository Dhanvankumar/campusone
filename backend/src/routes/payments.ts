import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db.js'
import { getStudent } from '../access.js'
import { notFound } from '../errors.js'

export const paymentsRouter = Router()

/** Everything a receipt page needs. A student sees their own receipts only. */
paymentsRouter.get('/:id/receipt', async (req, res) => {
  const id = z.coerce.number().int().positive().parse(req.params.id)
  const r = await pool.query(
    `SELECT id, student_id, receipt_no AS "receiptNo", amount, method, note, paid_on AS "paidOn" FROM payments WHERE id = $1`, [id],
  )
  const p = r.rows[0]
  if (!p) throw notFound('Receipt not found')
  const student = await getStudent(req.user!, p.student_id) // 404 if outside the user's scope
  res.json({ payment: { id: p.id, receiptNo: p.receiptNo, amount: p.amount, method: p.method, note: p.note, paidOn: p.paidOn }, student })
})
