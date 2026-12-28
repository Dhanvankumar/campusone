import { useState } from 'react'
import { AFFILIATIONS } from '../lib/affiliations'
import { MOBILE_RE, cleanMobile } from '../lib/utils'
import { useStore } from '../lib/store'
import { Button, EmailInput, Field, Input, Modal, Select } from './ui'

/** Small "add on the spot" popups used inside the admission form (staff only). */

const Err = ({ children }: { children: string }) =>
  children ? <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">{children}</p> : null

export function AddInstitutionModal({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: (name: string) => void }) {
  const { colleges, addCollege } = useStore()
  const BLANK = { name: '', short: '', affiliation: AFFILIATIONS[0]!.id, place: '' }
  const [f, setF] = useState(BLANK)
  const [error, setError] = useState('')
  const close = () => { setF(BLANK); setError(''); onClose() }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const name = f.name.trim()
    const short = f.short.trim().toUpperCase()
    if (name.length < 2) return setError('Enter the institution name.')
    if (!/^[A-Z0-9]{2,6}$/.test(short)) return setError('The short code must be 2–6 letters or digits (for example DEG).')
    if (colleges.some((c) => c.short === short)) return setError(`The code ${short} is already used by another college.`)
    if (colleges.some((c) => c.name.toLowerCase() === name.toLowerCase())) return setError('An institution with this name already exists.')
    addCollege({ name, short, affiliation: f.affiliation, place: f.place.trim(), courses: [] })
    onAdded(name)
    close()
  }

  return (
    <Modal open={open} onClose={close} title="Add institution">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Institution name *"><Input value={f.name} onChange={(e) => { setF({ ...f, name: e.target.value }); setError('') }} autoFocus required /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Short code (2–6) *"><Input value={f.short} maxLength={6} placeholder="e.g. DEG" onChange={(e) => { setF({ ...f, short: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }); setError('') }} required /></Field>
          <Field label="Affiliated with">
            <Select value={f.affiliation} onChange={(e) => setF({ ...f, affiliation: e.target.value })}>
              {AFFILIATIONS.map((a) => <option key={a.id} value={a.id}>{a.short} — {a.name}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Location (optional)"><Input value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} placeholder="e.g. Hajipur, Vaishali" /></Field>
        <Err>{error}</Err>
        <Button type="submit" className="w-full">Add institution</Button>
        <p className="text-center text-[11px] leading-5 text-muted">Add its courses next with “+ Add course”.</p>
      </form>
    </Modal>
  )
}

export function AddCourseModal({ open, onClose, collegeId, collegeName, onAdded }: {
  open: boolean; onClose: () => void; collegeId?: string; collegeName?: string; onAdded: (name: string) => void
}) {
  const { courses, addCourse } = useStore()
  const BLANK = { name: '', fee: '', years: '3' }
  const [f, setF] = useState(BLANK)
  const [error, setError] = useState('')
  const close = () => { setF(BLANK); setError(''); onClose() }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const name = f.name.trim()
    const fee = Number(f.fee)
    const years = Number(f.years)
    if (!collegeId) return setError('Choose the institution first.')
    if (!name || name.length > 80) return setError('Enter the course name.')
    if (!Number.isInteger(fee) || fee < 0 || fee > 10_000_000) return setError('The fee must be a whole number, like 12000.')
    if (!Number.isInteger(years) || years < 1 || years > 8) return setError('Years must be between 1 and 8.')
    if (courses.some((c) => c.collegeId === collegeId && c.name.toLowerCase() === name.toLowerCase())) return setError('This course already exists in the institution.')
    addCourse(collegeId, { name, fee, years })
    onAdded(name)
    close()
  }

  return (
    <Modal open={open} onClose={close} title="Add course">
      <form onSubmit={submit} className="space-y-4">
        <p className="rounded-xl bg-canvas/70 px-4 py-2.5 text-sm text-muted">Institution: <span className="font-medium text-night-900">{collegeName ?? '—'}</span></p>
        <Field label="Course name *"><Input value={f.name} onChange={(e) => { setF({ ...f, name: e.target.value }); setError('') }} placeholder="e.g. BA LLB" autoFocus required /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Total fee (₹) *"><Input value={f.fee} inputMode="numeric" onChange={(e) => { setF({ ...f, fee: e.target.value.replace(/\D/g, '') }); setError('') }} placeholder="e.g. 35000" required /></Field>
          <Field label="Duration (years) *"><Input value={f.years} inputMode="numeric" maxLength={1} onChange={(e) => { setF({ ...f, years: e.target.value.replace(/\D/g, '') }); setError('') }} required /></Field>
        </div>
        <Err>{error}</Err>
        <Button type="submit" className="w-full">Add course</Button>
      </form>
    </Modal>
  )
}

export function AddMitraModal({ open, onClose, collegeIds, onAdded }: {
  open: boolean; onClose: () => void; collegeIds: string[]; onAdded: (id: string) => void
}) {
  const { colleges, addMitra } = useStore()
  const BLANK = { name: '', phone: '', email: '' }
  const [f, setF] = useState(BLANK)
  const [error, setError] = useState('')
  const close = () => { setF(BLANK); setError(''); onClose() }
  const names = colleges.filter((c) => collegeIds.includes(c.id)).map((c) => c.name).join(', ')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!f.name.trim()) return setError('Enter the Mitra name.')
    if (!MOBILE_RE.test(f.phone)) return setError('Enter a valid 10-digit mobile number (it starts with 6, 7, 8 or 9).')
    if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) return setError('Enter a valid Gmail / email address.')
    if (collegeIds.length === 0) return setError('Choose the institution first.')
    const id = addMitra({ name: f.name.trim(), phone: f.phone, email: f.email.trim() || undefined, commissionType: 'percent', commissionValue: 10, collegeIds })
    onAdded(id)
    close()
  }

  return (
    <Modal open={open} onClose={close} title="Add College Mitra">
      <form onSubmit={submit} className="space-y-4">
        <p className="rounded-xl bg-canvas/70 px-4 py-2.5 text-sm text-muted">For: <span className="font-medium text-night-900">{names || '—'}</span></p>
        <Field label="Name *"><Input value={f.name} onChange={(e) => { setF({ ...f, name: e.target.value }); setError('') }} autoFocus required /></Field>
        <Field label="Mobile (10 digits) *"><Input value={f.phone} inputMode="numeric" maxLength={10} onChange={(e) => { setF({ ...f, phone: cleanMobile(e.target.value) }); setError('') }} required /></Field>
        <Field label="Gmail address (optional)">
          <EmailInput value={f.email} onChange={(v) => { setF({ ...f, email: v }); setError('') }} placeholder="name@gmail.com" />
        </Field>
        <Err>{error}</Err>
        <Button type="submit" className="w-full">Add College Mitra</Button>
        <p className="text-center text-[11px] leading-5 text-muted">Commission starts at 10% of the fee. Change it later on the College Mitra page.</p>
      </form>
    </Modal>
  )
}
