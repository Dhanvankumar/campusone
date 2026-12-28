import { useMemo } from 'react'
import { USERS } from './seed'
import { useStore } from './store'
import type { Course, FeeStatus, College, Mitra, Payment, Role, Student, User } from './types'
import { feeOf, paidOf, statusOf } from './utils'

export const STAFF: Role[] = ['super_admin', 'admin', 'accountant']

export function useUser(): User | null {
  const id = useStore((s) => s.userId)
  const adminId = useStore((s) => s.sessionAdminId)
  const admin = useStore((s) => s.admins.find((a) => a.id === adminId))
  const base = USERS.find((u) => u.id === id) ?? null
  if (base?.role === 'admin' && adminId) {
    // A signed-in Admin follows their account: removed or disabled by the Super Admin → signed out at once
    if (!admin || !admin.active) return null
    return { ...base, name: admin.name, collegeId: admin.collegeId }
  }
  return base
}
export interface Row {
  student: Student
  course: Course
  college: College
  mitra?: Mitra
  fee: number
  paid: number
  due: number
  status: FeeStatus
}

/** Everything the signed-in user is allowed to see, already joined and with fee maths done. */
export function useScope() {
  const user = useUser()
  const { students, payments, courses, colleges, mitras, activeCollege } = useStore()

  return useMemo(() => {
    const role = user?.role
    const visible = students.filter((s) => {
      if (!user) return false
      if (role === 'super_admin') return activeCollege === 'all' || s.collegeId === activeCollege
      if (role === 'admin' || role === 'accountant') return s.collegeId === user.collegeId
      if (role === 'student') return s.id === user.studentId
      if (role === 'mitra') return s.mitraId === user.mitraId
      return false
    })

    const toRow = (s: Student): Row => {
      const fee = feeOf(s, courses)
      const paid = paidOf(s.id, payments)
      return {
        student: s,
        course: courses.find((c) => c.id === s.courseId)!,
        college: colleges.find((c) => c.id === s.collegeId)!,
        mitra: mitras.find((m) => m.id === s.mitraId),
        fee, paid, due: Math.max(fee - paid, 0), status: statusOf(paid, fee),
      }
    }

    const ids = new Set(visible.map((s) => s.id))
    return {
      user,
      rows: visible.map(toRow),
      // Global search pool: super admin → every college, admin/accountant → own college, others → nothing
      searchRows: (role === 'super_admin'
        ? students
        : role === 'admin' || role === 'accountant'
          ? students.filter((s) => s.collegeId === user?.collegeId)
          : []
      ).map(toRow),
      payments: payments.filter((p: Payment) => ids.has(p.studentId)),
      isStaff: !!role && STAFF.includes(role),
      canSearch: !!role && STAFF.includes(role),
      canAddStudent: role === 'super_admin' || role === 'admin',
      canCollect: !!role && STAFF.includes(role),
    }
  }, [user, students, payments, courses, colleges, mitras, activeCollege])
}
