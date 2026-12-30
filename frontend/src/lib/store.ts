import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { BILLS, COLLEGES, COURSES, MITRAS, PAYMENTS, STUDENTS } from './seed'
import type { AdminAccount, AdmissionApplication, Bill, College, Course, Mitra, Payment, PayMethod, Student } from './types'
import { billTotal, uid, unbilledFor } from './utils'
import { buildDemo, isDemoId } from './demo'

interface NewStudent { collegeId: string; courseId: string; name: string; fatherName: string; phone: string; mitraId?: string; registrationNo?: string }
interface NewPayment { studentId: string; amount: number; method: PayMethod; utr?: string; note?: string }
interface NewMitra { name: string; phone: string; email?: string; commissionType: Mitra['commissionType']; commissionValue: number; collegeIds: string[] }
interface NewCollege { name: string; short: string; affiliation: string; place: string; courses: { name: string; fee: number; years?: number }[] }
type NewAdmissionApplication = Omit<AdmissionApplication, 'id' | 'submittedAt'>

interface State {
  userId: string | null
  activeCollege: string // 'all' | college id (only meaningful for super admin)
  sessionAdminId: string | null // the Admin account that is signed in (null for other roles)
  admins: AdminAccount[]
  profilePictures: Record<string, string>
  colleges: College[]
  courses: Course[]
  students: Student[]
  payments: Payment[]
  mitras: Mitra[]
  bills: Bill[]
  admissionApplications: AdmissionApplication[]

  login: (userId: string, adminId?: string) => void
  addAdmin: (i: Omit<AdminAccount, 'id' | 'createdAt' | 'active' | 'lastLogin'>) => string
  updateAdmin: (id: string, patch: Partial<Omit<AdminAccount, 'id'>>) => void
  deleteAdmin: (id: string) => void
  logout: () => void
  setActiveCollege: (id: string) => void
  setProfilePicture: (userId: string, dataUrl: string) => void
  submitAdmission: (input: NewAdmissionApplication) => string
  addStudent: (i: NewStudent) => string
  admitApplication: (applicationId: string) => string | null
  deleteStudent: (id: string) => { ok: boolean; reason?: string }
  deleteApplication: (id: string) => void
  updateStudent: (id: string, patch: Partial<Omit<Student, 'id' | 'billId'>>) => void
  collectPayment: (i: NewPayment) => string
  addMitra: (i: NewMitra) => string
  addCollege: (i: NewCollege) => string
  addCourse: (collegeId: string, i: { name: string; fee: number; years?: number }) => string
  generateBill: (mitraId: string, studentIds: string[], basis?: Record<string, number>) => string | null
  markBillPaid: (billId: string) => void
  resetDemo: () => void
  loadDemoData: () => void
  removeDemoData: () => void
}

const initial = () => ({
  profilePictures: {},
  colleges: COLLEGES, courses: COURSES, students: STUDENTS, payments: PAYMENTS, mitras: MITRAS, bills: BILLS,
  admissionApplications: [] as AdmissionApplication[],
  admins: [] as AdminAccount[],
})

const pad = (n: number, w: number) => String(n).padStart(w, '0')

/**
 * Single source of truth. Every write goes through an action, so swapping this file for
 * API calls (React Query + your backend) later does not touch any page component.
 */
export const useStore = create<State>()(
  persist(
    (set, get) => ({
      userId: null,
      activeCollege: 'all',
      sessionAdminId: null,
      ...initial(),

      login: (userId, adminId) => set({ userId, activeCollege: 'all', sessionAdminId: adminId ?? null }),
      logout: () => set({ userId: null, sessionAdminId: null }),

      addAdmin: (i) => {
        const id = uid('a')
        set({ admins: [...get().admins, { ...i, id, active: true, createdAt: new Date().toISOString() }] })
        return id
      },
      updateAdmin: (id, patch) => set({ admins: get().admins.map((a) => (a.id === id ? { ...a, ...patch } : a)) }),
      deleteAdmin: (id) => set({ admins: get().admins.filter((a) => a.id !== id) }),
      setActiveCollege: (activeCollege) => set({ activeCollege }),
      setProfilePicture: (userId, dataUrl) =>
        set({ profilePictures: { ...get().profilePictures, [userId]: dataUrl } }),
      submitAdmission: (input) => {
        const id = uid('app')
        set({
          admissionApplications: [
            { ...input, id, submittedAt: new Date().toISOString() },
            ...get().admissionApplications,
          ],
        })
        return id
      },

      addStudent: (i) => {
        const { students, colleges } = get()
        const college = colleges.find((c) => c.id === i.collegeId)!
        // roll numbers run in a separate series per college
        const next = students.filter((s) => s.collegeId === i.collegeId).length + 1
        const id = uid('s')
        const student: Student = {
          id, ...i,
          roll: `${college.short}${String(new Date().getFullYear()).slice(2)}${pad(next, 3)}`,
          admissionDate: new Date().toISOString(),
        }
        set({ students: [student, ...students] })
        return id
      },

      /** Turns an application into a student record (once); returns the student id, or null if the college/course no longer exists. */
      admitApplication: (applicationId) => {
        const { admissionApplications, colleges, courses } = get()
        const app = admissionApplications.find((a) => a.id === applicationId)
        if (!app) return null
        if (app.studentId) return app.studentId
        const college = colleges.find((c) => c.name === app.institution)
        const course = college && courses.find((k) => k.collegeId === college.id && k.name === app.course)
        if (!college || !course) return null
        const id = get().addStudent({
          collegeId: college.id, courseId: course.id, name: app.applicantName, fatherName: app.guardianName,
          phone: app.phone, mitraId: app.mitraId,
        })
        get().updateStudent(id, {
          dateOfBirth: app.dateOfBirth, email: app.email || undefined, address: app.address, photo: app.profilePicture,
          gender: app.gender, bloodGroup: app.bloodGroup, motherName: app.motherName, category: app.category,
          nationality: app.nationality, aadhaar: app.aadhaar, guardianPhone: app.guardianPhone, session: app.session,
          prevQualification: app.prevQualification, prevBoard: app.prevBoard, prevYear: app.prevYear, prevPercent: app.prevPercent,
        })
        set({ admissionApplications: get().admissionApplications.map((a) => (a.id === applicationId ? { ...a, studentId: id } : a)) })
        return id
      },

      /** Removes the student with their payments. A student already on a Mitra bill is kept, so the bill stays correct. */
      deleteStudent: (id) => {
        const { students, payments, bills, admissionApplications } = get()
        const s = students.find((x) => x.id === id)
        if (!s) return { ok: false, reason: 'Student not found.' }
        if (s.billId || bills.some((b) => b.lines.some((l) => l.studentId === id))) {
          return { ok: false, reason: 'This student is part of a College Mitra bill, so the record cannot be deleted.' }
        }
        set({
          students: students.filter((x) => x.id !== id),
          payments: payments.filter((p) => p.studentId !== id),
          admissionApplications: admissionApplications.filter((a) => a.studentId !== id),
        })
        return { ok: true }
      },
      deleteApplication: (id) => set((st) => ({ admissionApplications: st.admissionApplications.filter((a) => a.id !== id) })),

      updateStudent: (id, patch) => set({ students: get().students.map((s) => (s.id === id ? { ...s, ...patch } : s)) }),

      collectPayment: (i) => {
        const { payments, students, colleges } = get()
        const s = students.find((x) => x.id === i.studentId)!
        const college = colleges.find((c) => c.id === s.collegeId)!
        const seq = payments.filter((p) => p.collegeId === s.collegeId).length + 1
        const id = uid('p')
        const payment: Payment = {
          id, ...i, collegeId: s.collegeId,
          receiptNo: `${college.short}/${String(new Date().getFullYear()).slice(2)}/${pad(seq, 4)}`,
          date: new Date().toISOString(),
        }
        set({ payments: [...payments, payment] })
        return id
      },

      addCollege: (i) => {
        const id = uid('c')
        const college: College = { id, name: i.name, short: i.short, affiliation: i.affiliation, place: i.place || undefined }
        const newCourses: Course[] = i.courses.map((k) => ({ id: uid('k'), collegeId: id, name: k.name, fee: k.fee, years: k.years }))
        set({ colleges: [...get().colleges, college], courses: [...get().courses, ...newCourses] })
        return id
      },

      addCourse: (collegeId, i) => {
        const id = uid('k')
        set({ courses: [...get().courses, { id, collegeId, name: i.name, fee: i.fee, years: i.years }] })
        return id
      },

      addMitra: (i) => {
        const id = uid('m')
        set({ mitras: [...get().mitras, { id, ...i }] })
        return id
      },

      generateBill: (mitraId, studentIds, basis) => {
        const { mitras, students, payments, bills } = get()
        const m = mitras.find((x) => x.id === mitraId)!
        // only the students that were picked for this bill (and only if they are still billable)
        const pick = new Set(studentIds)
        const pool = students.filter((s) => pick.has(s.id))
        const lines = unbilledFor(m, pool, payments, basis).map((x) => ({
          studentId: x.student.id, paid: x.paid, amount: x.amount,
        }))
        if (!lines.length) return null
        const id = uid('b')
        const bill: Bill = {
          id, mitraId, lines, status: 'unpaid', date: new Date().toISOString(),
          billNo: `MB/${String(new Date().getFullYear()).slice(2)}/${pad(bills.length + 1, 4)}`, total: 0,
        }
        bill.total = billTotal(bill)
        const billed = new Set(lines.map((l) => l.studentId))
        set({
          bills: [bill, ...bills],
          students: students.map((s) => (billed.has(s.id) ? { ...s, billId: id } : s)),
        })
        return id
      },

      markBillPaid: (billId) => {
        const { bills } = get()
        const now = new Date()
        set({
          bills: bills.map((b) => (b.id === billId && b.status !== 'paid'
            ? { ...b, status: 'paid', paidDate: now.toISOString(), receiptNo: `MR/${String(now.getFullYear()).slice(2)}/${pad(bills.filter((x) => x.status === 'paid').length + 1, 4)}` }
            : b)),
        })
      },

      loadDemoData: () => {
        const { students, payments, mitras, courses } = get()
        if (students.some((s) => isDemoId(s.id))) return
        const demo = buildDemo((cid) => courses.find((c) => c.id === cid)?.fee ?? 0)
        set({
          mitras: [...mitras, ...demo.mitras.filter((m) => !mitras.some((x) => x.id === m.id))],
          students: [...students, ...demo.students],
          payments: [...payments, ...demo.payments],
        })
      },
      removeDemoData: () => set((st) => ({
        mitras: st.mitras.filter((m) => !isDemoId(m.id)),
        students: st.students.filter((s) => !isDemoId(s.id)).map((s) => (s.mitraId && isDemoId(s.mitraId) ? { ...s, mitraId: undefined, billId: undefined } : s)),
        payments: st.payments.filter((p) => !isDemoId(p.id) && !isDemoId(p.studentId)),
        bills: st.bills.filter((b) => !isDemoId(b.mitraId)),
      })),
      resetDemo: () => set({ ...initial(), userId: null, activeCollege: 'all', sessionAdminId: null }),
    }),
    {
      name: 'campusone-v1',
      version: 3,
      migrate: (saved, from) => {
        const s = saved as Partial<State>
        // v2 added affiliation + place on colleges: fill them in for the colleges saved by v1
        const seed = new Map(COLLEGES.map((c) => [c.id, c]))
        if (s.colleges) s.colleges = s.colleges.map((c) => ({ affiliation: seed.get(c.id)?.affiliation, place: seed.get(c.id)?.place, ...c }))
        // v3 removed all demo data: clear the demo students, College Mitra, payments, bills and applications saved earlier
        // (colleges, courses, Admin accounts and the Super Admin login are kept)
        if (from < 3) {
          s.students = []; s.payments = []; s.bills = []; s.mitras = []; s.admissionApplications = []
        }
        return s as State
      },
    },
  ),
)
