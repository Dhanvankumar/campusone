import type { Db } from './db.js'
import { badRequest, conflict, notFound } from './errors.js'

const pad = (n: number, w: number) => String(n).padStart(w, '0')
const yy = (d = new Date()) => d.getFullYear() % 100

/** Race-safe running number: one series per scope (and year). */
async function nextNo(db: Db, scope: string, year = yy()): Promise<number> {
  const r = await db.query(
    `INSERT INTO counters (scope, yy, value) VALUES ($1, $2, 1)
     ON CONFLICT (scope, yy) DO UPDATE SET value = counters.value + 1 RETURNING value`,
    [scope, year],
  )
  return r.rows[0].value as number
}

export interface NewStudent {
  collegeId: number; courseId: number
  name: string; fatherName: string; phone: string
  mitraId?: number | null; admissionDate?: string
}

export async function createStudent(db: Db, i: NewStudent): Promise<number> {
  const c = await db.query(`SELECT short FROM colleges WHERE id = $1 AND active`, [i.collegeId])
  if (!c.rows[0]) throw notFound('College not found')
  const k = await db.query(`SELECT 1 FROM courses WHERE id = $1 AND college_id = $2`, [i.courseId, i.collegeId])
  if (!k.rows[0]) throw badRequest('That course does not belong to this college')
  if (i.mitraId) {
    const m = await db.query(`SELECT 1 FROM mitra_colleges WHERE mitra_id = $1 AND college_id = $2`, [i.mitraId, i.collegeId])
    if (!m.rows[0]) throw badRequest('This Mitra does not work with this college')
  }
  const n = await nextNo(db, `roll:${i.collegeId}`)
  const roll = `${c.rows[0].short}${pad(yy(), 2)}${pad(n, 3)}`
  const r = await db.query(
    `INSERT INTO students (college_id, course_id, name, father_name, roll_no, phone, admission_date, mitra_id)
     VALUES ($1,$2,$3,$4,$5,$6,COALESCE($7::date, CURRENT_DATE),$8) RETURNING id`,
    [i.collegeId, i.courseId, i.name, i.fatherName, roll, i.phone, i.admissionDate ?? null, i.mitraId ?? null],
  )
  return r.rows[0].id as number
}

export interface NewPayment {
  studentId: number; amount: number; method: 'Cash' | 'UPI' | 'Card' | 'Bank'
  note?: string | null; createdBy?: number | null; paidOn?: string
}

/** Must run inside a transaction: locks the student row so two cashiers cannot overpay together. */
export async function recordPayment(db: Db, p: NewPayment): Promise<number> {
  const s = await db.query(
    `SELECT s.college_id, c.fee, col.short,
            COALESCE((SELECT SUM(amount) FROM payments WHERE student_id = s.id), 0)::int AS paid
     FROM students s JOIN courses c ON c.id = s.course_id JOIN colleges col ON col.id = s.college_id
     WHERE s.id = $1 FOR UPDATE OF s`,
    [p.studentId],
  )
  const row = s.rows[0]
  if (!row) throw notFound('Student not found')
  const remaining = row.fee - row.paid
  if (remaining <= 0) throw conflict('Fee is already fully paid')
  if (p.amount > remaining) throw badRequest(`Amount is more than the remaining fee (${remaining})`)
  const n = await nextNo(db, `receipt:${row.college_id}`)
  const receipt = `${row.short}/${pad(yy(), 2)}/${pad(n, 4)}`
  const r = await db.query(
    `INSERT INTO payments (student_id, college_id, receipt_no, amount, method, note, paid_on, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,COALESCE($7::timestamptz, now()),$8) RETURNING id`,
    [p.studentId, row.college_id, receipt, p.amount, p.method, p.note ?? null, p.paidOn ?? null, p.createdBy ?? null],
  )
  return r.rows[0].id as number
}

export const commissionFor = (type: 'percent' | 'fixed', value: number, paid: number) =>
  type === 'percent' ? Math.round((paid * value) / 100) : value

/**
 * Raises one commission bill for a Mitra at one college, covering every admission that has paid something
 * and has not been billed yet. Commission is on what the student has paid so far. Must run in a transaction.
 */
export async function generateBill(db: Db, mitraId: number, collegeId: number): Promise<number> {
  const m = await db.query(`SELECT commission_type, commission_value FROM mitras WHERE id = $1`, [mitraId])
  if (!m.rows[0]) throw notFound('Mitra not found')
  // lock the unbilled admissions first so two people cannot bill the same students at once
  await db.query(`SELECT id FROM students WHERE mitra_id = $1 AND college_id = $2 AND bill_id IS NULL FOR UPDATE`, [mitraId, collegeId])
  const rows = (await db.query(
    `SELECT s.id, SUM(p.amount)::int AS paid
     FROM students s JOIN payments p ON p.student_id = s.id
     WHERE s.mitra_id = $1 AND s.college_id = $2 AND s.bill_id IS NULL
     GROUP BY s.id HAVING SUM(p.amount) > 0`,
    [mitraId, collegeId],
  )).rows as Array<{ id: number; paid: number }>
  if (!rows.length) throw conflict('Nothing to bill: no paid, unbilled admissions')
  const lines = rows.map((r) => ({ ...r, amount: commissionFor(m.rows[0].commission_type, m.rows[0].commission_value, r.paid) }))
  const total = lines.reduce((s, l) => s + l.amount, 0)
  const billNo = `MB/${pad(yy(), 2)}/${pad(await nextNo(db, 'bill'), 4)}`
  const b = await db.query(
    `INSERT INTO bills (bill_no, mitra_id, college_id, total) VALUES ($1,$2,$3,$4) RETURNING id`,
    [billNo, mitraId, collegeId, total],
  )
  const billId = b.rows[0].id as number
  for (const l of lines) {
    await db.query(`INSERT INTO bill_lines (bill_id, student_id, paid, amount) VALUES ($1,$2,$3,$4)`, [billId, l.id, l.paid, l.amount])
    await db.query(`UPDATE students SET bill_id = $1 WHERE id = $2`, [billId, l.id])
  }
  return billId
}
