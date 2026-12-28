import type { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { config } from './config.js'
import { pool, type Db } from './db.js'
import { HttpError, forbidden, notFound } from './errors.js'

export type Role = 'super_admin' | 'admin' | 'accountant' | 'student' | 'mitra'
export const STAFF: Role[] = ['super_admin', 'admin', 'accountant']

export interface AuthUser {
  id: number
  name: string
  role: Role
  collegeId: number | null
  studentId: number | null
  mitraId: number | null
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request { user?: AuthUser }
  }
}

export const signToken = (userId: number) =>
  jwt.sign({ sub: String(userId) }, config.jwtSecret, { algorithm: 'HS256', expiresIn: '8h' })

/** Loads the user fresh from the database on every request, so a disabled account or changed role takes effect at once. */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) throw new HttpError(401, 'Please sign in')
  let sub: string
  try {
    const p = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] })
    sub = String(typeof p === 'object' ? p.sub : '')
  } catch {
    throw new HttpError(401, 'Session expired, please sign in again')
  }
  const r = await pool.query(
    `SELECT id, name, role, college_id, student_id, mitra_id FROM users WHERE id = $1 AND active`,
    [Number(sub)],
  )
  const u = r.rows[0]
  if (!u) throw new HttpError(401, 'Account not found or disabled')
  req.user = { id: u.id, name: u.name, role: u.role, collegeId: u.college_id, studentId: u.student_id, mitraId: u.mitra_id }
  next()
}

export const requireRole = (...roles: Role[]) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user || !roles.includes(req.user.role)) throw forbidden()
  next()
}

/**
 * The college a staff user is allowed to work in.
 * super_admin → whatever they ask for (or all); admin/accountant → only their own college.
 */
export function collegeFor(user: AuthUser, requested?: number | null): number | null {
  if (user.role === 'super_admin') return requested ?? null
  if (user.role === 'admin' || user.role === 'accountant') {
    if (requested && requested !== user.collegeId) throw forbidden('That college is not yours')
    return user.collegeId
  }
  return requested ?? null
}

/* ---------------- students (joined with fee maths) ---------------- */

const BASE = `
  SELECT s.id, s.college_id, col.name AS college_name, col.short AS college_short,
         s.course_id, c.name AS course_name, c.fee,
         s.name, s.father_name, s.roll_no, s.phone, s.admission_date::text AS admission_date,
         s.mitra_id, m.name AS mitra_name, s.bill_id,
         COALESCE(p.paid, 0)::int AS paid,
         CASE WHEN c.fee > 0 AND COALESCE(p.paid,0) >= c.fee THEN 'paid'
              WHEN COALESCE(p.paid,0) > 0 THEN 'partial' ELSE 'pending' END AS status
  FROM students s
  JOIN colleges col ON col.id = s.college_id
  JOIN courses  c   ON c.id   = s.course_id
  LEFT JOIN mitras m ON m.id = s.mitra_id
  LEFT JOIN (SELECT student_id, SUM(amount)::int AS paid FROM payments GROUP BY student_id) p ON p.student_id = s.id`

export interface StudentRow {
  id: number; collegeId: number; collegeName: string; collegeShort: string
  courseId: number; courseName: string; fee: number
  name: string; fatherName: string; rollNo: string; phone: string; admissionDate: string
  mitraId: number | null; mitraName: string | null; billId: number | null
  paid: number; due: number; status: 'paid' | 'partial' | 'pending'
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const toStudent = (r: any): StudentRow => ({
  id: r.id, collegeId: r.college_id, collegeName: r.college_name, collegeShort: r.college_short,
  courseId: r.course_id, courseName: r.course_name, fee: r.fee,
  name: r.name, fatherName: r.father_name, rollNo: r.roll_no, phone: r.phone, admissionDate: r.admission_date,
  mitraId: r.mitra_id, mitraName: r.mitra_name, billId: r.bill_id,
  paid: r.paid, due: Math.max(r.fee - r.paid, 0), status: r.status,
})

/** SQL condition limiting students to what this user may see. Pushes its parameter onto `params`. */
function scopeSql(user: AuthUser, params: unknown[], collegeId?: number | null): string {
  const add = (v: unknown) => { params.push(v); return `$${params.length}` }
  switch (user.role) {
    case 'super_admin': return collegeId ? `s.college_id = ${add(collegeId)}` : 'TRUE'
    case 'admin':
    case 'accountant': return `s.college_id = ${add(user.collegeId)}`
    case 'student': return `s.id = ${add(user.studentId)}`
    case 'mitra': return `s.mitra_id = ${add(user.mitraId)}`
  }
}

export interface ListOpts {
  q?: string
  status?: 'paid' | 'partial' | 'pending'
  collegeId?: number | null
  mitraId?: number
  limit?: number
  offset?: number
}

/** Multi-word search: every word must match name, father's name, roll no, phone, course or college. */
export async function listStudents(user: AuthUser, o: ListOpts = {}, db: Db = pool) {
  const params: unknown[] = []
  const where = [scopeSql(user, params, o.collegeId)]
  if (o.mitraId) { params.push(o.mitraId); where.push(`s.mitra_id = $${params.length}`) }
  const tokens = (o.q ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 6)
  for (const t of tokens) {
    params.push(`%${t.replace(/[\\%_]/g, (m) => '\\' + m)}%`)
    const i = `$${params.length}`
    where.push(`(s.name ILIKE ${i} OR s.father_name ILIKE ${i} OR s.roll_no ILIKE ${i} OR s.phone ILIKE ${i} OR c.name ILIKE ${i} OR col.name ILIKE ${i})`)
  }
  const limit = Math.min(Math.max(o.limit ?? 50, 1), 200)
  const offset = Math.max(o.offset ?? 0, 0)
  let outer = ''
  if (o.status) { params.push(o.status); outer = `WHERE r.status = $${params.length}` }
  params.push(limit + 1, offset)
  const sql = `SELECT * FROM (${BASE} WHERE ${where.join(' AND ')}) r ${outer}
               ORDER BY r.admission_date DESC, r.id DESC LIMIT $${params.length - 1} OFFSET $${params.length}`
  const rows = (await db.query(sql, params)).rows.map(toStudent)
  return { items: rows.slice(0, limit), hasMore: rows.length > limit }
}

/** One student, or 404 — also 404 (not 403) when it exists but is outside the user's scope, so ids cannot be probed. */
export async function getStudent(user: AuthUser, id: number, db: Db = pool): Promise<StudentRow> {
  const params: unknown[] = [id]
  const cond = scopeSql(user, params)
  const r = await db.query(`${BASE} WHERE s.id = $1 AND ${cond}`, params)
  if (!r.rows[0]) throw notFound('Student not found')
  return toStudent(r.rows[0])
}
