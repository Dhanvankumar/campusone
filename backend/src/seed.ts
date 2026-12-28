// Demo data for local development. Do NOT run against a production database.
import { randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { config } from './config.js'
import { pool, tx } from './db.js'
import { createStudent, recordPayment } from './services.js'

const existing = await pool.query(`SELECT COUNT(*)::int AS n FROM colleges`)
if (existing.rows[0].n > 0) {
  console.error('Database already has data; refusing to seed. Use a fresh database.')
  await pool.end()
  process.exit(1)
}

const password = config.seedPassword || randomBytes(9).toString('base64url')
const hash = await bcrypt.hash(password, 10)

const COLLEGES = [
  { name: 'Degree College', short: 'DEG', courses: [['B.A.', 12000], ['B.Sc.', 18000], ['B.Com.', 15000], ['BCA', 30000]] },
  { name: 'Law College', short: 'LAW', courses: [['LLB', 28000], ['BA LLB', 35000]] },
  { name: 'Intermediate College', short: 'INT', courses: [['Intermediate Arts', 8000], ['Intermediate Science', 12000], ['Intermediate Commerce', 10000]] },
] as const
const FIRST = ['Aarav', 'Ananya', 'Rohit', 'Priya', 'Vikas', 'Sneha', 'Aman', 'Kavya', 'Rahul', 'Nisha', 'Sumit', 'Divya']
const LAST = ['Kumar', 'Singh', 'Jha', 'Mishra', 'Sharma', 'Yadav', 'Prasad', 'Roy']
const FATHER = ['Ramesh', 'Suresh', 'Mahesh', 'Dinesh', 'Rajesh', 'Anil', 'Sanjay', 'Vinod']

await tx(async (c) => {
  const collegeIds: number[] = []
  const courseIds: number[][] = []
  for (const col of COLLEGES) {
    const r = await c.query(`INSERT INTO colleges (name, short) VALUES ($1,$2) RETURNING id`, [col.name, col.short])
    collegeIds.push(r.rows[0].id)
    const ids: number[] = []
    for (const [name, fee] of col.courses) {
      ids.push((await c.query(`INSERT INTO courses (college_id, name, fee) VALUES ($1,$2,$3) RETURNING id`, [r.rows[0].id, name, fee])).rows[0].id)
    }
    courseIds.push(ids)
  }

  const mitraDefs = [
    ['Rakesh Sinha', '9800000011', 'percent', 10, [0, 2]],
    ['Pooja Kumari', '9800000022', 'fixed', 1500, [0, 1, 2]],
    ['Amit Raj', '9800000033', 'percent', 8, [1]],
  ] as const
  const mitraIds: number[] = []
  for (const [name, phone, type, value, cols] of mitraDefs) {
    const m = await c.query(`INSERT INTO mitras (name, phone, commission_type, commission_value) VALUES ($1,$2,$3,$4) RETURNING id`, [name, phone, type, value])
    mitraIds.push(m.rows[0].id)
    for (const i of cols) await c.query(`INSERT INTO mitra_colleges (mitra_id, college_id) VALUES ($1,$2)`, [m.rows[0].id, collegeIds[i]])
  }

  let firstStudent = 0
  for (let i = 0; i < 18; i++) {
    const ci = i % 3
    const courses = courseIds[ci]!
    const last = LAST[(i * 3) % LAST.length]!
    const mitraIx = i % 2 === 0 ? [0, 1, 2].filter((j) => (mitraDefs[j]![4] as readonly number[]).includes(ci))[i % 2] : undefined
    const sid = await createStudent(c, {
      collegeId: collegeIds[ci]!, courseId: courses[i % courses.length]!,
      name: `${FIRST[i % FIRST.length]} ${last}`, fatherName: `${FATHER[(i * 5) % FATHER.length]} ${last}`,
      phone: `98000${String(10000 + i * 37).padStart(5, '0')}`,
      mitraId: mitraIx === undefined ? null : mitraIds[mitraIx] ?? null,
    })
    if (i === 0) firstStudent = sid
    const fee = (await c.query(`SELECT c.fee FROM students s JOIN courses c ON c.id = s.course_id WHERE s.id = $1`, [sid])).rows[0].fee as number
    const plan = i % 4 === 0 ? [1] : i % 4 === 1 ? [0.5, 0.25] : i % 4 === 2 ? [0.4] : []
    for (const frac of plan) {
      await recordPayment(c, { studentId: sid, amount: Math.round((fee * frac) / 100) * 100, method: (['UPI', 'Cash', 'Bank'] as const)[i % 3]! })
    }
  }

  const users = [
    ['Foundation Owner', 'owner@campusone.test', 'super_admin', null, null, null],
    ['Degree College Admin', 'admin.deg@campusone.test', 'admin', collegeIds[0], null, null],
    ['Law College Accounts', 'accounts.law@campusone.test', 'accountant', collegeIds[1], null, null],
    ['Rakesh Sinha', 'mitra.rakesh@campusone.test', 'mitra', null, null, mitraIds[0]],
    ['Demo Student', 'student@campusone.test', 'student', null, firstStudent, null],
  ] as const
  for (const [name, email, role, college, student, mitra] of users) {
    await c.query(
      `INSERT INTO users (name, email, password_hash, role, college_id, student_id, mitra_id) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [name, email, hash, role, college, student, mitra],
    )
  }
})

console.log('Seeded demo data. Sign in with any of these (same password for all):')
console.log('  owner@campusone.test  admin.deg@campusone.test  accounts.law@campusone.test  mitra.rakesh@campusone.test  student@campusone.test')
console.log(`  password: ${password}`)
await pool.end()
