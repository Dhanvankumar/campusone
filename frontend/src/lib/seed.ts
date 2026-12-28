import type { Bill, College, Course, Mitra, Payment, Student, User } from './types'

/**
 * Starting data. The colleges and their courses are the institution set-up (edit or add more in the
 * app). Students, College Mitra, payments and bills start empty: everything is entered in the app.
 * Course fees are placeholders until the real fee structure is entered.
 */
export const COLLEGES: College[] = [
  { id: 'c_deg', name: 'Degree College', short: 'DEG', affiliation: 'bbabu', place: 'Hajipur, Vaishali' },
  { id: 'c_law', name: 'Law College', short: 'LAW', affiliation: 'bbabu', place: 'Hajipur, Vaishali' },
  { id: 'c_int', name: 'Intermediate College', short: 'INT', affiliation: 'bseb', place: 'Hajipur, Vaishali' },
]

export const COURSES: Course[] = [
  { id: 'k_ba', collegeId: 'c_deg', name: 'B.A.', fee: 12000, years: 3 },
  { id: 'k_bsc', collegeId: 'c_deg', name: 'B.Sc.', fee: 18000, years: 3 },
  { id: 'k_bcom', collegeId: 'c_deg', name: 'B.Com.', fee: 15000, years: 3 },
  { id: 'k_bca', collegeId: 'c_deg', name: 'BCA', fee: 30000, years: 3 },
  { id: 'k_llb', collegeId: 'c_law', name: 'LLB', fee: 28000, years: 3 },
  { id: 'k_balllb', collegeId: 'c_law', name: 'BA LLB', fee: 35000, years: 5 },
  { id: 'k_ia', collegeId: 'c_int', name: 'Intermediate Arts', fee: 8000, years: 2 },
  { id: 'k_isc', collegeId: 'c_int', name: 'Intermediate Science', fee: 12000, years: 2 },
  { id: 'k_icom', collegeId: 'c_int', name: 'Intermediate Commerce', fee: 10000, years: 2 },
]

export const MITRAS: Mitra[] = []
export const STUDENTS: Student[] = []
export const PAYMENTS: Payment[] = []
export const BILLS: Bill[] = []

export const USERS: User[] = [
  { id: 'u_super', name: 'Foundation Owner', role: 'super_admin' },
  { id: 'u_admin', name: 'Degree College Admin', role: 'admin', collegeId: 'c_deg' },
]

export const ROLE_LABEL: Record<User['role'], string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  accountant: 'Accountant',
  mitra: 'College Mitra',
  student: 'Student',
}
