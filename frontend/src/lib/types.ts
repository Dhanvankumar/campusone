export type Role = 'super_admin' | 'admin' | 'accountant' | 'student' | 'mitra'
export type FeeStatus = 'paid' | 'partial' | 'pending'
export type PayMethod = 'Cash' | 'UPI' | 'Card' | 'Bank'

export interface College { id: string; name: string; short: string; affiliation?: string; place?: string }
/** A college Admin login, created and managed by the Super Admin. Only a salted hash of the password is kept. */
export interface AdminAccount {
  id: string
  name: string
  email: string
  collegeId: string
  salt: string
  hash: string
  active: boolean
  createdAt: string
  lastLogin?: string
}
export interface Course { id: string; collegeId: string; name: string; fee: number; years?: number }

export interface Student {
  id: string
  collegeId: string
  courseId: string
  name: string
  fatherName: string
  roll: string
  phone: string
  admissionDate: string // ISO
  mitraId?: string
  registrationNo?: string // university / board registration number, entered by staff
  collegeIdNo?: string // overrides the auto college ID (see collegeIdOf)
  dateOfBirth?: string // ISO date
  gender?: 'Male' | 'Female' | 'Other'
  bloodGroup?: string
  email?: string
  address?: string
  photo?: string // data URL, carried over from the admission form
  motherName?: string
  category?: string // General / OBC / EBC / SC / ST / EWS
  nationality?: string
  aadhaar?: string // 12 digits, optional
  guardianPhone?: string
  session?: string // admission session, e.g. "2026-27"
  prevQualification?: string // last exam passed
  prevBoard?: string // board / university of that exam
  prevYear?: string
  prevPercent?: string
  billId?: string // set once the Mitra commission for this admission is billed
}

export interface Payment {
  id: string
  studentId: string
  collegeId: string
  receiptNo: string
  amount: number
  method: PayMethod
  utr?: string // UPI transaction reference (UTR) number
  date: string // ISO
  note?: string
}

export interface Mitra {
  id: string
  name: string
  phone: string
  email?: string
  commissionType: 'fixed' | 'percent'
  commissionValue: number
  collegeIds: string[]
}

export interface BillLine { studentId: string; paid: number; amount: number }
export interface Bill {
  id: string
  billNo: string
  mitraId: string
  date: string
  lines: BillLine[]
  total: number
  status: 'unpaid' | 'paid'
  paidDate?: string // ISO, set when the bill is marked paid
  receiptNo?: string // payment receipt number, issued when the bill is marked paid
}

export interface User {
  id: string
  name: string
  role: Role
  collegeId?: string
  studentId?: string
  mitraId?: string
}

export interface AdmissionApplication {
  id: string
  profilePicture?: string
  applicantName: string
  guardianName: string
  dateOfBirth: string
  phone: string
  email: string
  institution: string
  course: string
  address: string
  mitraId?: string // College Mitra the applicant came through, if any
  gender?: 'Male' | 'Female' | 'Other'
  bloodGroup?: string
  motherName?: string
  category?: string // General / OBC / EBC / SC / ST / EWS
  nationality?: string
  aadhaar?: string // 12 digits, optional
  guardianPhone?: string
  session?: string // admission session, e.g. "2026-27"
  prevQualification?: string // last exam passed
  prevBoard?: string // board / university of that exam
  prevYear?: string
  prevPercent?: string
  studentId?: string // set once the application is admitted as a student
  submittedAt: string
}
