import { Router } from 'express'
import { z } from 'zod'
import { pool, tx } from '../db.js'
import { collegeFor, getStudent, listStudents, requireRole } from '../access.js'
import { badRequest } from '../errors.js'
import { createStudent, recordPayment } from '../services.js'

export const studentsRouter = Router()

const Id = z.coerce.number().int().positive()

const ListQ = z.object({
  q: z.string().max(100).optional(),
  status: z.enum(['paid', 'partial', 'pending']).optional(),
  collegeId: Id.optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
})

studentsRouter.get('/', async (req, res) => {
  const q = ListQ.parse(req.query)
  const u = req.user!
  res.json(await listStudents(u, { ...q, collegeId: u.role === 'super_admin' ? q.collegeId : null }))
})

const NewStudent = z.object({
  collegeId: Id.optional(),
  courseId: Id,
  name: z.string().trim().min(2).max(100),
  fatherName: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^[0-9+\- ]{8,15}$/, 'Enter a valid phone number'),
  mitraId: Id.nullish(),
  admissionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
})

studentsRouter.post('/', requireRole('super_admin', 'admin'), async (req, res) => {
  const b = NewStudent.parse(req.body)
  const collegeId = collegeFor(req.user!, b.collegeId)
  if (!collegeId) throw badRequest('collegeId is required')
  const id = await tx((c) => createStudent(c, { ...b, collegeId }))
  res.status(201).json(await getStudent(req.user!, id))
})

studentsRouter.get('/:id', async (req, res) => {
  const student = await getStudent(req.user!, Id.parse(req.params.id))
  const payments = (await pool.query(
    `SELECT id, receipt_no AS "receiptNo", amount, method, note, paid_on AS "paidOn"
     FROM payments WHERE student_id = $1 ORDER BY paid_on DESC, id DESC`, [student.id],
  )).rows
  res.json({ student, payments })
})

const Pay = z.object({
  amount: z.number().int().positive().max(10_000_000),
  method: z.enum(['Cash', 'UPI', 'Card', 'Bank']),
  note: z.string().trim().max(200).optional(),
})

studentsRouter.post('/:id/payments', requireRole('super_admin', 'admin', 'accountant'), async (req, res) => {
  const b = Pay.parse(req.body)
  const student = await getStudent(req.user!, Id.parse(req.params.id)) // also enforces college scope
  const paymentId = await tx((c) => recordPayment(c, { studentId: student.id, ...b, createdBy: req.user!.id }))
  res.status(201).json({ paymentId, student: await getStudent(req.user!, student.id) })
})
