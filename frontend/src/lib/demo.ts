import type { Mitra, Payment, PayMethod, Student } from './types'

/**
 * Optional sample records so the screens can be tried out. Every id starts with "demo_", so the whole
 * set can be removed again with one click (see the Dashboard) without touching real entries.
 */
export const DEMO_PREFIX = 'demo_'
export const isDemoId = (id: string) => id.startsWith(DEMO_PREFIX)

const SHORT: Record<string, string> = { c_deg: 'DEG', c_law: 'LAW', c_int: 'INT' }

export const DEMO_MITRAS: Mitra[] = [
  { id: 'demo_m1', name: 'Rakesh Kumar', phone: '9835012345', email: 'rakesh.demo@gmail.com', commissionType: 'percent', commissionValue: 10, collegeIds: ['c_deg', 'c_int'] },
  { id: 'demo_m2', name: 'Sunita Devi', phone: '9955023456', commissionType: 'fixed', commissionValue: 2000, collegeIds: ['c_law', 'c_deg'] },
  { id: 'demo_m3', name: 'Manoj Singh', phone: '9304034567', commissionType: 'percent', commissionValue: 8, collegeIds: ['c_int', 'c_law'] },
]

type Seed = {
  name: string; father: string; mother: string; gender: 'Male' | 'Female'; college: string; course: string
  mitra?: string; date: string; dob: string; phone: string; category: string; paid: number[]; method?: PayMethod
}

const SEEDS: Seed[] = [
  { name: 'Aman Kumar', father: 'Ramesh Kumar', mother: 'Geeta Devi', gender: 'Male', college: 'c_law', course: 'k_llb', mitra: 'demo_m2', date: '2025-07-08', dob: '2003-03-14', phone: '9801110001', category: 'General', paid: [28000], method: 'UPI' },
  { name: 'Priya Kumari', father: 'Suresh Prasad', mother: 'Meena Devi', gender: 'Female', college: 'c_deg', course: 'k_bsc', mitra: 'demo_m1', date: '2025-07-15', dob: '2004-08-02', phone: '9801110002', category: 'OBC', paid: [10000, 8000], method: 'Cash' },
  { name: 'Rohit Raj', father: 'Anil Raj', mother: 'Kiran Devi', gender: 'Male', college: 'c_deg', course: 'k_ba', mitra: 'demo_m1', date: '2025-08-01', dob: '2004-01-21', phone: '9801110003', category: 'EBC', paid: [6000], method: 'UPI' },
  { name: 'Sneha Singh', father: 'Vijay Singh', mother: 'Poonam Singh', gender: 'Female', college: 'c_int', course: 'k_isc', mitra: 'demo_m3', date: '2025-08-10', dob: '2008-11-05', phone: '9801110004', category: 'General', paid: [12000], method: 'Cash' },
  { name: 'Abhishek Yadav', father: 'Dinesh Yadav', mother: 'Sarita Yadav', gender: 'Male', college: 'c_int', course: 'k_ia', date: '2025-08-12', dob: '2008-06-30', phone: '9801110005', category: 'OBC', paid: [4000], method: 'Cash' },
  { name: 'Nisha Parveen', father: 'Mohd. Iqbal', mother: 'Shabana Khatoon', gender: 'Female', college: 'c_law', course: 'k_balllb', mitra: 'demo_m3', date: '2025-08-20', dob: '2007-09-18', phone: '9801110006', category: 'General', paid: [20000, 15000], method: 'UPI' },
  { name: 'Vikash Thakur', father: 'Brij Thakur', mother: 'Usha Devi', gender: 'Male', college: 'c_deg', course: 'k_bcom', mitra: 'demo_m2', date: '2025-09-02', dob: '2004-04-09', phone: '9801110007', category: 'EBC', paid: [15000], method: 'Bank' },
  { name: 'Anjali Sharma', father: 'Pankaj Sharma', mother: 'Rekha Sharma', gender: 'Female', college: 'c_deg', course: 'k_bca', date: '2025-09-05', dob: '2005-02-12', phone: '9801110008', category: 'General', paid: [15000], method: 'UPI' },
  { name: 'Deepak Paswan', father: 'Ramchandra Paswan', mother: 'Lalita Devi', gender: 'Male', college: 'c_int', course: 'k_icom', mitra: 'demo_m1', date: '2026-04-18', dob: '2009-05-27', phone: '9801110009', category: 'SC', paid: [10000], method: 'Cash' },
  { name: 'Kajal Kumari', father: 'Sanjay Mahto', mother: 'Sunaina Devi', gender: 'Female', college: 'c_law', course: 'k_llb', mitra: 'demo_m2', date: '2026-05-06', dob: '2003-12-01', phone: '9801110010', category: 'OBC', paid: [14000], method: 'UPI' },
  { name: 'Ravi Shankar', father: 'Uday Shankar', mother: 'Mamta Devi', gender: 'Male', college: 'c_deg', course: 'k_bsc', date: '2026-06-11', dob: '2005-07-19', phone: '9801110011', category: 'General', paid: [], method: 'Cash' },
  { name: 'Pooja Rani', father: 'Harendra Rai', mother: 'Savitri Devi', gender: 'Female', college: 'c_int', course: 'k_ia', mitra: 'demo_m3', date: '2026-06-20', dob: '2009-10-08', phone: '9801110012', category: 'EBC', paid: [8000], method: 'UPI' },
]

const sessionOfDate = (iso: string) => {
  const d = new Date(iso)
  const y = d.getFullYear() - (d.getMonth() < 3 ? 1 : 0)
  return `${y}-${String((y + 1) % 100).padStart(2, '0')}`
}

export function buildDemo(courseFee: (courseId: string) => number) {
  const students: Student[] = []
  const payments: Payment[] = []
  const counters: Record<string, number> = {}
  SEEDS.forEach((s, i) => {
    const sid = `demo_s${i + 1}`
    const n = (counters[s.college] = (counters[s.college] ?? 0) + 1)
    students.push({
      id: sid, collegeId: s.college, courseId: s.course, name: s.name, fatherName: s.father, motherName: s.mother,
      roll: `${SHORT[s.college]}${s.date.slice(2, 4)}${String(n).padStart(3, '0')}`, phone: s.phone,
      admissionDate: new Date(`${s.date}T10:00:00`).toISOString(), mitraId: s.mitra, dateOfBirth: s.dob, gender: s.gender,
      category: s.category, nationality: 'Indian', address: 'Hajipur, Vaishali, Bihar - 844101', session: sessionOfDate(s.date),
    })
    s.paid.forEach((amt, k) => {
      const when = new Date(`${s.date}T11:00:00`)
      when.setDate(when.getDate() + k * 30)
      const method: PayMethod = s.method ?? 'Cash'
      payments.push({
        id: `demo_p${i + 1}_${k + 1}`, studentId: sid, collegeId: s.college,
        receiptNo: `${SHORT[s.college]}/${String(when.getFullYear()).slice(2)}/D${String(payments.length + 1).padStart(3, '0')}`,
        amount: Math.min(amt, courseFee(s.course)), method,
        utr: method === 'UPI' ? `4${String(2026000000 + i * 7919 + k * 104729).padStart(11, '0')}` : undefined,
        date: when.toISOString(), note: k === 0 && s.paid.length > 1 ? '1st installment' : undefined,
      })
    })
  })
  return { mitras: DEMO_MITRAS, students, payments }
}
