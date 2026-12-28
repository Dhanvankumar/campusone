import type { Bill, Course, FeeStatus, Mitra, Payment, Student } from './types'
import { showToast } from './toast'

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
export const money = (n: number) => inr.format(n)

/** Academic session of an admission date, April to March: 12 Jun 2026 → "2026-27". */
export const sessionOf = (iso: string) => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1
  return `${y}-${String(y + 1).slice(2)}`
}

/** Session list for dropdowns: 2010-11 up to the current session, newest first. */
export const sessionOptions = () => {
  const last = Number(sessionOf(new Date().toISOString()).slice(0, 4))
  return Array.from({ length: last - 2010 + 1 }, (_, i) => `${last - i}-${String(last - i + 1).slice(2)}`)
}
/** The session a student was admitted in: the one entered on the form, else worked out from the admission date. */
export const studentSession = (s: Pick<Student, 'session' | 'admissionDate'>) => s.session || sessionOf(s.admissionDate)

/** Indian mobile numbers are 10 digits and start with 6, 7, 8 or 9. */
export const MOBILE_RE = /^[6-9]\d{9}$/
/**
 * Keeps only digits and stops at 10. A number that starts with 0–5 cannot be an Indian mobile number,
 * so it is not accepted and a short message pops up for a few seconds.
 */
export const cleanMobile = (v: string) => {
  const digits = v.replace(/\D/g, '')
  if (/^[0-5]/.test(digits)) {
    showToast('Mobile number must start with 6, 7, 8 or 9.')
    return ''
  }
  return digits.slice(0, 10)
}

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

export const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 9)}`
export const cn = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ')

export const initials = (name: string) =>
  name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('')

/** Fee maths — kept pure so it is trivial to unit-test or move to the backend later. */
export const paidOf = (studentId: string, payments: Payment[]) =>
  payments.reduce((s, p) => (p.studentId === studentId ? s + p.amount : s), 0)

export const feeOf = (s: Student, courses: Course[]) => courses.find((c) => c.id === s.courseId)?.fee ?? 0

export const statusOf = (paid: number, fee: number): FeeStatus =>
  paid >= fee && fee > 0 ? 'paid' : paid > 0 ? 'partial' : 'pending'

export const STATUS_LABEL: Record<FeeStatus, string> = {
  paid: 'Payment Done',
  partial: 'Partial',
  pending: 'Pending',
}

/** Mitra commission on what a student has actually paid (bill is raised only after money is received). */
export const commissionFor = (m: Mitra, paid: number) =>
  m.commissionType === 'percent' ? Math.round((paid * m.commissionValue) / 100) : m.commissionValue

/**
 * Fee heads of a course (demo split of the course fee + one-off certificate charges).
 * `core` heads add up to the course fee and are ticked by default; the rest are optional extras.
 */
export interface FeeHead { id: string; name: string; amount: number; core: boolean }
export const feeHeadsOf = (c: Course): FeeHead[] => {
  const part = (p: number) => Math.round((c.fee * p) / 100 / 100) * 100
  const adm = part(20), tui = part(50), exam = part(15), lib = part(5)
  return [
    { id: 'adm', name: 'Admission fee', amount: adm, core: true },
    { id: 'tui', name: 'Tuition fee', amount: tui, core: true },
    { id: 'exam', name: 'Examination fee', amount: exam, core: true },
    { id: 'lib', name: 'Library & lab', amount: lib, core: true },
    { id: 'dev', name: 'Development fee', amount: c.fee - adm - tui - exam - lib, core: true },
    { id: 'clc', name: 'CLC', amount: 300, core: false },
    { id: 'slc', name: 'SLC', amount: 300, core: false },
    { id: 'idc', name: 'ID card', amount: 100, core: false },
    { id: 'bon', name: 'Bonafide certificate', amount: 100, core: false },
  ]
}

/** `basis` optionally caps the amount a student's commission is worked out on (per student id). */
export const unbilledFor = (m: Mitra, students: Student[], payments: Payment[], basis?: Record<string, number>) =>
  students
    .filter((s) => s.mitraId === m.id && !s.billId)
    .map((s) => {
      const received = paidOf(s.id, payments)
      return { student: s, paid: basis?.[s.id] !== undefined ? Math.min(received, basis[s.id]!) : received }
    })
    .filter((x) => x.paid > 0)
    .map((x) => ({ ...x, amount: commissionFor(m, x.paid) }))

export const billTotal = (b: Bill) => b.lines.reduce((s, l) => s + l.amount, 0)

/** Indian-system amount in words, e.g. 12500 → "Twelve Thousand Five Hundred Rupees Only". */
export function amountInWords(n: number): string {
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
    'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
  const two = (x: number) => (x < 20 ? a[x]! : `${b[Math.floor(x / 10)]}${x % 10 ? ' ' + a[x % 10] : ''}`)
  const three = (x: number) =>
    `${x >= 100 ? a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : ''}${x % 100 ? two(x % 100) : ''}`
  if (n === 0) return 'Zero Rupees Only'
  const parts: string[] = []
  const units: Array<[number, string]> = [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand']]
  let rest = Math.floor(n)
  for (const [v, label] of units) {
    if (rest >= v) { parts.push(`${three(Math.floor(rest / v))} ${label}`); rest %= v }
  }
  if (rest) parts.push(three(rest))
  return `${parts.join(' ')} Rupees Only`
}

/** College ID card number: the one saved for the student, otherwise built from the roll number (e.g. LAW-ID-26002). */
export const collegeIdOf = (s: Student, c?: { short: string }) =>
  s.collegeIdNo || `${c?.short ?? 'ID'}-ID-${s.roll.slice((c?.short ?? '').length)}`

/** Course length in years: the saved value, else a standard length by name, else 1 (one instalment). */
const STANDARD_YEARS: Record<string, number> = { 'ba llb': 5, llb: 3, bca: 3, 'b.a.': 3, 'b.sc.': 3, 'b.com.': 3 }
export const courseYears = (c: Pick<Course, 'name' | 'years'>) =>
  c.years ?? STANDARD_YEARS[c.name.trim().toLowerCase()] ?? (/^intermediate/i.test(c.name) ? 2 : 1)
