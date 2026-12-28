import type { Row } from './hooks'
import { STATUS_LABEL, collegeIdOf, fmtDate, studentSession } from './utils'

/**
 * Makes text comparable: lower case, accents removed, and every special character (. , - / @ # ' etc.)
 * turned into a space, so "RAM-chandra", "ram chandra" and "Ram.Chandra" all look the same.
 */
export const normText = (v: string) =>
  v.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, ' ').trim()

/** True when every word of the query is found in the text (as part of a word, or across spaces). */
export function matchesQuery(haystack: string, query: string): boolean {
  const q = normText(query)
  if (!q) return true
  const h = normText(haystack)
  const compact = h.replace(/ /g, '')
  return q.split(' ').every((t) => h.includes(t) || compact.includes(t))
}

/** Everything a student can be found by. */
export function studentSearchText(r: Row): string {
  const s = r.student
  return [
    s.name, s.fatherName, s.motherName, s.roll, collegeIdOf(s, r.college), s.registrationNo,
    s.phone, s.guardianPhone, s.email, s.aadhaar, s.address, s.gender, s.bloodGroup, s.category,
    r.course.name, r.college.name, r.college.short, studentSession(s),
    r.mitra?.name, r.mitra?.phone, r.mitra ? 'college mitra' : 'direct',
    STATUS_LABEL[r.status], fmtDate(s.admissionDate), s.admissionDate.slice(0, 10),
  ].filter(Boolean).join(' ')
}
