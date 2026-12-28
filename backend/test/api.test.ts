// End-to-end checks against a running API with a freshly seeded demo database.
//   BASE_URL=http://localhost:4000 TEST_PASSWORD=<seed password> npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'

const BASE = process.env.BASE_URL ?? 'http://localhost:4000'
const PASSWORD = process.env.TEST_PASSWORD ?? ''
assert.ok(PASSWORD, 'Set TEST_PASSWORD to the password printed by `npm run db:seed`')

/* eslint-disable @typescript-eslint/no-explicit-any */
async function call(token: string | null, method: string, path: string, body?: unknown) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: res.status, body: (await res.json().catch(() => null)) as any }
}
async function login(email: string) {
  const r = await call(null, 'POST', '/api/auth/login', { email, password: PASSWORD })
  assert.equal(r.status, 200, `login ${email}`)
  return r.body.token as string
}

test('auth', async () => {
  assert.equal((await call(null, 'POST', '/api/auth/login', { email: 'owner@campusone.test', password: 'wrong' })).status, 401)
  assert.equal((await call(null, 'GET', '/api/students')).status, 401)
  assert.equal((await call('garbage', 'GET', '/api/students')).status, 401)
})

test('super admin sees all colleges; college admin only their own', async () => {
  const owner = await login('owner@campusone.test')
  const admin = await login('admin.deg@campusone.test')
  const all = (await call(owner, 'GET', '/api/students?limit=200')).body.items as any[]
  assert.equal(all.length, 18)
  assert.deepEqual([...new Set(all.map((s) => s.collegeShort))].sort(), ['DEG', 'INT', 'LAW'])
  const mine = (await call(admin, 'GET', '/api/students?limit=200')).body.items as any[]
  assert.ok(mine.length > 0 && mine.every((s) => s.collegeShort === 'DEG'))
  // a college admin cannot widen the scope with a query parameter
  const sneaky = (await call(admin, 'GET', `/api/students?collegeId=${all.find((s) => s.collegeShort === 'LAW').collegeId}`)).body.items as any[]
  assert.ok(sneaky.every((s) => s.collegeShort === 'DEG'))
})

test('global search: name, father name, roll number; staff only; scoped', async () => {
  const owner = await login('owner@campusone.test')
  const admin = await login('admin.deg@campusone.test')
  const student = await login('student@campusone.test')
  const all = (await call(owner, 'GET', '/api/students?limit=200')).body.items as any[]
  const s = all.find((x) => x.collegeShort === 'LAW')
  const byRoll = (await call(owner, 'GET', `/api/search?q=${encodeURIComponent(s.rollNo)}`)).body.items
  assert.ok(byRoll.some((x: any) => x.id === s.id))
  const byFather = (await call(owner, 'GET', `/api/search?q=${encodeURIComponent(s.fatherName)}`)).body.items
  assert.ok(byFather.some((x: any) => x.id === s.id))
  const byName = (await call(owner, 'GET', `/api/search?q=${encodeURIComponent(s.name.toLowerCase())}`)).body.items
  assert.ok(byName.some((x: any) => x.id === s.id))
  // Degree admin cannot find a Law student, even by exact roll number
  const hidden = (await call(admin, 'GET', `/api/search?q=${encodeURIComponent(s.rollNo)}`)).body.items
  assert.equal(hidden.length, 0)
  assert.equal((await call(student, 'GET', '/api/search?q=a')).status, 403)
  // wildcards are literal text, not patterns
  assert.equal((await call(owner, 'GET', '/api/search?q=%25')).body.items.length, 0)
})

test('student sees only their own profile and receipts', async () => {
  const owner = await login('owner@campusone.test')
  const student = await login('student@campusone.test')
  const me = (await call(student, 'GET', '/api/auth/me')).body.user
  const other = ((await call(owner, 'GET', '/api/students?limit=200')).body.items as any[]).find((x) => x.id !== me.studentId)
  assert.equal((await call(student, 'GET', `/api/students/${other.id}`)).status, 404)
  assert.equal((await call(student, 'GET', `/api/students/${me.studentId}`)).status, 200)
  assert.equal((await call(student, 'GET', '/api/students')).body.items.length, 1)
  assert.equal((await call(student, 'POST', `/api/students/${me.studentId}/payments`, { amount: 100, method: 'Cash' })).status, 403)
  assert.equal((await call(student, 'GET', '/api/mitras')).status, 403)
})

test('fee collection, receipt numbers, overpay guard, Payment Done', async () => {
  const admin = await login('admin.deg@campusone.test')
  const list = (await call(admin, 'GET', '/api/students?status=pending&limit=200')).body.items as any[]
  const s = list[0]
  assert.ok(s, 'needs a pending student in the seed')
  assert.equal((await call(admin, 'POST', `/api/students/${s.id}/payments`, { amount: s.fee + 1, method: 'Cash' })).status, 400)
  assert.equal((await call(admin, 'POST', `/api/students/${s.id}/payments`, { amount: -5, method: 'Cash' })).status, 400)
  assert.equal((await call(admin, 'POST', `/api/students/${s.id}/payments`, { amount: 100.5, method: 'Cash' })).status, 400)
  const half = Math.floor(s.fee / 2)
  const p1 = await call(admin, 'POST', `/api/students/${s.id}/payments`, { amount: half, method: 'UPI' })
  assert.equal(p1.status, 201)
  assert.equal(p1.body.student.status, 'partial')
  const p2 = await call(admin, 'POST', `/api/students/${s.id}/payments`, { amount: s.fee - half, method: 'Cash' })
  assert.equal(p2.body.student.status, 'paid')
  assert.equal(p2.body.student.due, 0)
  assert.equal((await call(admin, 'POST', `/api/students/${s.id}/payments`, { amount: 1, method: 'Cash' })).status, 409)
  const detail = (await call(admin, 'GET', `/api/students/${s.id}`)).body
  assert.equal(detail.payments.length, 2)
  assert.match(detail.payments[0].receiptNo, /^DEG\/\d{2}\/\d{4}$/)
  assert.notEqual(detail.payments[0].receiptNo, detail.payments[1].receiptNo)
  const rc = await call(admin, 'GET', `/api/payments/${detail.payments[0].id}/receipt`)
  assert.equal(rc.status, 200)
  assert.equal(rc.body.student.id, s.id)
})

test('college admin cannot act outside their college', async () => {
  const owner = await login('owner@campusone.test')
  const admin = await login('admin.deg@campusone.test')
  const law = ((await call(owner, 'GET', '/api/students?limit=200')).body.items as any[]).find((x) => x.collegeShort === 'LAW')
  assert.equal((await call(admin, 'GET', `/api/students/${law.id}`)).status, 404)
  assert.equal((await call(admin, 'POST', `/api/students/${law.id}/payments`, { amount: 100, method: 'Cash' })).status, 404)
  assert.equal((await call(admin, 'POST', '/api/students', {
    collegeId: law.collegeId, courseId: law.courseId, name: 'Test Person', fatherName: 'Test Father', phone: '9811111111',
  })).status, 403)
  assert.equal((await call(admin, 'POST', '/api/colleges', { name: 'X College', short: 'XC' })).status, 403)
})

test('new student gets next roll number in their college series', async () => {
  const admin = await login('admin.deg@campusone.test')
  const cols = (await call(admin, 'GET', '/api/colleges')).body
  assert.equal(cols.colleges.length, 1)
  const course = cols.courses[0]
  const a = await call(admin, 'POST', '/api/students', { courseId: course.id, name: 'Test Person', fatherName: 'Test Father', phone: '9811111111' })
  assert.equal(a.status, 201)
  const b = await call(admin, 'POST', '/api/students', { courseId: course.id, name: 'Second Person', fatherName: 'Test Father', phone: '9811111112' })
  assert.match(a.body.rollNo, /^DEG\d{2}\d{3}$/)
  assert.equal(Number(b.body.rollNo.slice(-3)), Number(a.body.rollNo.slice(-3)) + 1)
  assert.equal((await call(admin, 'POST', '/api/students', { courseId: course.id, name: 'X', fatherName: 'Y', phone: 'abc' })).status, 400)
})

test('Mitra: sees only own admissions; bill raised once, after payment', async () => {
  const mitra = await login('mitra.rakesh@campusone.test')
  const admin = await login('admin.deg@campusone.test')
  const mine = (await call(mitra, 'GET', '/api/students?limit=200')).body.items as any[]
  assert.ok(mine.length > 0)
  const me = (await call(mitra, 'GET', '/api/auth/me')).body.user
  assert.ok(mine.every((s) => s.mitraId === me.mitraId))
  assert.equal((await call(mitra, 'GET', '/api/search?q=a')).status, 403)
  assert.equal((await call(mitra, 'POST', `/api/mitras/${me.mitraId}/bills`, {})).status, 403)
  assert.equal((await call(mitra, 'GET', '/api/mitras')).body.items.length, 1)

  const before = (await call(admin, 'GET', `/api/mitras/${me.mitraId}`)).body
  assert.ok(before.unbilledCount > 0)
  const gen = await call(admin, 'POST', `/api/mitras/${me.mitraId}/bills`, {})
  assert.equal(gen.status, 201)
  assert.equal((await call(admin, 'POST', `/api/mitras/${me.mitraId}/bills`, {})).status, 409) // nothing left to bill
  const bill = (await call(admin, 'GET', `/api/bills/${gen.body.billId}`)).body
  assert.equal(bill.bill.total, bill.lines.reduce((s: number, l: any) => s + l.amount, 0))
  assert.equal(bill.bill.total, before.unbilledAmount)
  assert.match(bill.bill.billNo, /^MB\/\d{2}\/\d{4}$/)
  // the Mitra can read their bill but cannot mark it paid
  assert.equal((await call(mitra, 'GET', `/api/bills/${gen.body.billId}`)).status, 200)
  assert.equal((await call(mitra, 'POST', `/api/bills/${gen.body.billId}/pay`)).status, 403)
  assert.equal((await call(admin, 'POST', `/api/bills/${gen.body.billId}/pay`)).status, 200)
  assert.equal((await call(admin, 'POST', `/api/bills/${gen.body.billId}/pay`)).status, 409)
})

test('Law accountant cannot read a Degree bill', async () => {
  const owner = await login('owner@campusone.test')
  const acc = await login('accounts.law@campusone.test')
  const m = (await call(owner, 'GET', '/api/mitras')).body.items.find((x: any) => x.name === 'Rakesh Sinha')
  const detail = (await call(owner, 'GET', `/api/mitras/${m.id}`)).body
  assert.ok(detail.bills.length > 0)
  assert.equal((await call(acc, 'GET', `/api/bills/${detail.bills[0].id}`)).status, 404)
})

test('super admin adds a college; dashboard is scoped', async () => {
  const owner = await login('owner@campusone.test')
  const admin = await login('admin.deg@campusone.test')
  const r = await call(owner, 'POST', '/api/colleges', { name: 'Test College', short: 'tst', courses: [{ name: 'Course A', fee: 5000 }] })
  assert.equal(r.status, 201)
  assert.equal((await call(owner, 'POST', '/api/colleges', { name: 'Dup', short: 'TST' })).status, 409)
  const dOwner = (await call(owner, 'GET', '/api/dashboard')).body
  const dAdmin = (await call(admin, 'GET', '/api/dashboard')).body
  assert.ok(dOwner.students > dAdmin.students)
  assert.equal(dOwner.due, dOwner.totalFee - dOwner.collected)
})
