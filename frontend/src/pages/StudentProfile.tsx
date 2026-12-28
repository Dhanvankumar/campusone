import { ArrowLeft, Award, BadgeCheck, CalendarClock, Camera, ChevronRight, Contact, FileCheck2, FileX2, Pencil, Receipt as ReceiptIcon, ScrollText, Trash2, type LucideIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useScope } from '../lib/hooks'
import { useStore } from '../lib/store'
import type { Payment, PayMethod, Student } from '../lib/types'
import { MOBILE_RE, cleanMobile, cn, collegeIdOf, courseYears, fmtDate, money, sessionOptions, studentSession } from '../lib/utils'
import { DOCUMENTS, type DocType } from './StudentDocument'
import { Avatar, Button, Card, EmailInput, Empty, Field, Input, Modal, Progress, Select, Table, Td, Th } from '../components/ui'

const METHODS: PayMethod[] = ['UPI', 'Cash', 'Card', 'Bank']

const DOC_ICONS: Record<DocType, LucideIcon> = { 'id-card': Contact, bonafide: FileCheck2, character: Award, slc: ScrollText, 'no-dues': FileX2 }
const docRow = 'group flex w-full cursor-pointer items-center gap-3 rounded-xl px-2 py-2 transition-colors duration-200 hover:bg-[#e8efeb]'
const docIcon = 'grid size-8 shrink-0 place-items-center rounded-lg bg-[#dfe9e3] text-[#0d4a33]'

/** Year-wise fee: the course fee is split equally over the course years and payments fill the earliest year first. */
function YearWiseFee({ years, fee, paid, currentYear, payments, admissionDate }: { years: number; fee: number; paid: number; currentYear: number; payments: Payment[]; admissionDate: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const per = fee / years
  const cols = Array.from({ length: years }, (_, i) => {
    const got = Math.min(Math.max(paid - i * per, 0), per)
    return { year: i + 1, got, left: per - got }
  })

  // Payments are applied to the earliest year first, so each receipt covers a slice of the running total.
  const slices = (year: number) => {
    const from = (year - 1) * per, to = year * per
    let run = 0
    return [...payments].sort((a, b) => +new Date(a.date) - +new Date(b.date)).flatMap((p) => {
      const start = run; run += p.amount
      const part = Math.min(run, to) - Math.max(start, from)
      return part > 0.5 ? [{ p, part }] : []
    })
  }
  const sel = open === null ? null : cols[open - 1]!
  const selStatus = sel ? (sel.left < 0.5 ? 'Paid' : sel.got > 0.5 ? 'Partial' : 'Not paid yet') : ''
  const rows = sel ? slices(sel.year) : []

  return (
    <div className="mt-6 border-t border-line pt-4">
      <div className="flex items-baseline justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-faint">Year-wise fee</p>
        <p className="text-[11px] text-faint">{years} {years === 1 ? 'year' : 'years'} · {money(Math.round(per))} / year</p>
      </div>
      <div className="mt-3 flex h-32 items-end gap-2.5" role="img" aria-label={cols.map((c) => `Year ${c.year}: paid ${money(Math.round(c.got))}, remaining ${money(Math.round(c.left))}`).join('; ')}>
        {cols.map((c) => (
          <button
            type="button" key={c.year} onClick={() => setOpen(c.year)} aria-label={`Year ${c.year} details`}
            className={cn(
              'group relative flex h-full flex-1 cursor-pointer flex-col justify-end rounded-md outline-none transition-all duration-200 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-[#0d4a33]',
              c.year === currentYear ? 'ring-2 ring-[#0d4a33] ring-offset-4 ring-offset-cream-50' : 'opacity-45 hover:opacity-100',
            )}
          >
            <div className="flex h-full flex-col justify-end overflow-hidden rounded-md bg-[#dfe9e3] transition-all duration-300 group-hover:brightness-95">
              <div className="w-full bg-[#0d4a33] transition-all duration-500" style={{ height: `${(c.got / per) * 100}%` }} />
            </div>
            <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-night-900 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100">
              Year {c.year} · paid {money(Math.round(c.got))} · left {money(Math.round(c.left))}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex gap-2.5 text-center text-[11px] text-muted">
        {cols.map((c) => (
          <span key={c.year} className="flex-1">
            {c.year === currentYear
              ? <span className="inline-flex flex-col items-center rounded-lg bg-[#0d4a33] px-2.5 py-1 font-semibold leading-tight text-white">Y{c.year}<span className="text-[8.5px] uppercase tracking-wider text-[#bcd3c6]">Now</span></span>
              : <>Y{c.year}</>}
          </span>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-faint">Tap a year to see its payments and what is left.</p>
      <ul className="mt-2 flex gap-5 text-[12px] text-muted">
        <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[#0d4a33]" />Paid <b className="font-semibold text-night-900">{money(paid)}</b></li>
        <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[#dfe9e3] ring-1 ring-[#cfdcd4]" />Remaining <b className="font-semibold text-night-900">{money(Math.max(fee - paid, 0))}</b></li>
      </ul>

      <Modal open={!!sel} onClose={() => setOpen(null)} title={sel ? `Year ${sel.year} of ${years} · fee details` : ''}>
        {sel && sel.year > currentYear && (
          <div className="space-y-4 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-[#dfe9e3] text-[#0d4a33]"><CalendarClock className="size-7" /></span>
            <p className="text-base font-semibold text-night-900">Year {sel.year} has not started yet</p>
            <p className="text-sm leading-6 text-muted">
              The student is in Year {currentYear} right now. Year {sel.year} is expected to begin around{' '}
              <b className="text-night-900">{fmtDate(new Date(+new Date(admissionDate) + (sel.year - 1) * 365.25 * 86_400_000).toISOString())}</b>,
              and its fee of <b className="text-night-900">{money(Math.round(per))}</b> will fall due then.
            </p>
            {sel.got >= 0.5 && (
              <p className="rounded-xl bg-[#f1f6f3] px-4 py-3 text-sm text-[#0d4a33]">{money(Math.round(sel.got))} has already been paid in advance for this year.</p>
            )}
            <p className="text-xs text-faint">Payment details for this year will appear here once the student reaches it.</p>
          </div>
        )}
        {sel && sel.year <= currentYear && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-xl bg-[#f1f6f3] p-3"><p className="text-[11px] uppercase tracking-wide text-faint">Year fee</p><p className="mt-1 font-semibold tabular-nums">{money(Math.round(per))}</p></div>
              <div className="rounded-xl bg-[#f1f6f3] p-3"><p className="text-[11px] uppercase tracking-wide text-faint">Paid</p><p className="mt-1 font-semibold tabular-nums text-[#0d4a33]">{money(Math.round(sel.got))}</p></div>
              <div className="rounded-xl bg-[#f1f6f3] p-3"><p className="text-[11px] uppercase tracking-wide text-faint">Remaining</p><p className="mt-1 font-semibold tabular-nums">{sel.left < 0.5 ? 'Nil' : money(Math.round(sel.left))}</p></div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Status</span>
              <span className="font-semibold text-night-900">{selStatus}{sel.year === currentYear && <span className="ml-2 rounded-full bg-[#dfe9e3] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#0d4a33]">Current year</span>}</span>
            </div>
            <Progress value={(sel.got / per) * 100} />

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-faint">Payments received for this year</p>
              {rows.length === 0 ? (
                <p className="mt-2 rounded-xl bg-[#f1f6f3] px-4 py-5 text-center text-sm text-muted">No payment has been applied to this year yet.</p>
              ) : (
                <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
                  {rows.map(({ p, part }) => (
                    <li key={p.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-[13px] font-medium text-night-900">{p.receiptNo}</p>
                        <p className="text-xs text-muted">{fmtDate(p.date)} · {p.method}{p.amount - part > 0.5 && ` · ${money(Math.round(p.amount))} paid in all, rest went to other years`}</p>
                      </div>
                      <span className="font-semibold tabular-nums">{money(Math.round(part))}</span>
                      <Link to={`/receipt/${p.id}`} className="text-xs font-semibold text-[#0d4a33] underline-offset-4 hover:underline">Receipt</Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {sel.left >= 0.5 && (
              <div className="rounded-xl border border-[#e6c27a] bg-[#fff4d6] px-4 py-3 text-sm text-[#7a4a05]">
                <b>{money(Math.round(sel.left))}</b> is still to be paid for this year.
              </div>
            )}
            <p className="text-[11px] text-faint">The course fee is split equally over {years} years, and each payment is applied to the earliest unpaid year first.</p>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default function StudentProfile() {
  const { id } = useParams()
  const nav = useNavigate()
  const { rows, payments, canCollect, isStaff, user } = useScope()
  const collectPayment = useStore((s) => s.collectPayment)
  const updateStudent = useStore((s) => s.updateStudent)
  const allStudents = useStore((s) => s.students)
  const applications = useStore((s) => s.admissionApplications)
  const colleges = useStore((s) => s.colleges)
  const deleteStudent = useStore((s) => s.deleteStudent)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [editing, setEditing] = useState(false)
  const allCourses = useStore((s) => s.courses)
  const allMitras = useStore((s) => s.mitras)
  const [det, setDet] = useState({
    name: '', father: '', phone: '', roll: '', admDate: '', collegeId: '', courseId: '', mitraId: '',
    reg: '', cid: '', dob: '', gender: '', blood: '', email: '', address: '', photo: '',
    mother: '', category: '', nationality: '', aadhaar: '', gphone: '', session: '', pq: '', pb: '', py: '', pp: '',
  })
  const photoInput = useRef<HTMLInputElement>(null)
  const [idError, setIdError] = useState('')

  const row = rows.find((r) => r.student.id === id)
  const application = applications.find((a) => a.studentId === id)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<PayMethod>('UPI')
  const [note, setNote] = useState('')
  const [utr, setUtr] = useState('')

  if (!row) return <Card><Empty>Student not found, or you don’t have access.</Empty></Card>

  const { student: s, course, college, mitra, fee, paid, due, status } = row
  const history = payments.filter((p) => p.studentId === s.id).sort((a, b) => +new Date(b.date) - +new Date(a.date))
  const amt = Number(amount || due)
  const ok = amt > 0 && amt <= due

  // which course year the student is in now, counted from the admission date
  const currentYear = Math.min(courseYears(course), Math.floor((Date.now() - +new Date(s.admissionDate)) / (365.25 * 86_400_000)) + 1)
  const canEditIds = user?.role === 'super_admin' || user?.role === 'admin'
  const openEdit = () => {
    setDet({
      name: s.name, father: s.fatherName, phone: s.phone, roll: s.roll, admDate: s.admissionDate.slice(0, 10),
      collegeId: s.collegeId, courseId: s.courseId, mitraId: s.mitraId ?? '',
      reg: s.registrationNo ?? '', cid: collegeIdOf(s, college), dob: s.dateOfBirth ?? '', gender: s.gender ?? '',
      blood: s.bloodGroup ?? '', email: s.email ?? '', address: s.address ?? '', photo: s.photo ?? '',
      mother: s.motherName ?? '', category: s.category ?? '', nationality: s.nationality ?? '', aadhaar: s.aadhaar ?? '', gphone: s.guardianPhone ?? '',
      session: studentSession(s), pq: s.prevQualification ?? '', pb: s.prevBoard ?? '', py: s.prevYear ?? '', pp: s.prevPercent ?? '',
    })
    setIdError(''); setEditing(true)
  }
  const choosePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return setIdError('Choose a JPG, PNG or WebP photo.')
    if (file.size > 2 * 1024 * 1024) return setIdError('Choose a photo smaller than 2 MB.')
    const reader = new FileReader()
    reader.onload = () => { if (typeof reader.result === 'string') { setDet((d) => ({ ...d, photo: reader.result as string })); setIdError('') } }
    reader.onerror = () => setIdError('Could not read that image. Please try another file.')
    reader.readAsDataURL(file)
  }
  const saveIds = (e: React.FormEvent) => {
    e.preventDefault()
    const registrationNo = det.reg.trim()
    const collegeIdNo = det.cid.trim()
    const name = det.name.trim()
    const fatherName = det.father.trim()
    const roll = det.roll.trim()
    const newCollege = colleges.find((c) => c.id === det.collegeId) ?? college
    if (!name) return setIdError('Student name cannot be empty.')
    if (!fatherName) return setIdError('Father’s name cannot be empty.')
    if (!MOBILE_RE.test(det.phone)) return setIdError('Enter a valid 10-digit mobile number (it starts with 6, 7, 8 or 9).')
    if (!roll) return setIdError('Roll number cannot be empty.')
    if (det.aadhaar && !/^\d{12}$/.test(det.aadhaar)) return setIdError('Aadhaar must be exactly 12 digits.')
    if (det.gphone && !MOBILE_RE.test(det.gphone)) return setIdError('Parent / secondary mobile must be a valid 10-digit mobile number (it starts with 6, 7, 8 or 9).')
    if (allStudents.some((x) => x.id !== s.id && x.roll.toLowerCase() === roll.toLowerCase())) return setIdError('This roll number belongs to another student.')
    if (!det.admDate) return setIdError('Choose the admission date.')
    if (!allCourses.some((k) => k.id === det.courseId && k.collegeId === det.collegeId)) return setIdError('Choose a course of the selected college.')
    if (!collegeIdNo) return setIdError('College ID cannot be empty.')
    if (det.email.trim() && !/^\S+@\S+\.\S+$/.test(det.email.trim())) return setIdError('Enter a valid email address.')
    const clash = (key: 'registrationNo' | 'collegeIdNo', value: string) =>
      allStudents.some((x) => x.id !== s.id && (key === 'collegeIdNo' ? collegeIdOf(x, colleges.find((c) => c.id === x.collegeId)) : x.registrationNo ?? '').toLowerCase() === value.toLowerCase())
    if (registrationNo && clash('registrationNo', registrationNo)) return setIdError('This registration number belongs to another student.')
    if (clash('collegeIdNo', collegeIdNo)) return setIdError('This College ID belongs to another student.')
    updateStudent(s.id, {
      name, fatherName, phone: det.phone, roll, collegeId: det.collegeId, courseId: det.courseId,
      mitraId: det.mitraId || undefined,
      admissionDate: det.admDate === s.admissionDate.slice(0, 10) ? s.admissionDate : new Date(det.admDate).toISOString(),
      registrationNo: registrationNo || undefined,
      collegeIdNo: collegeIdNo === collegeIdOf({ ...s, roll, collegeId: det.collegeId, collegeIdNo: undefined }, newCollege) ? undefined : collegeIdNo,
      dateOfBirth: det.dob || undefined,
      gender: (det.gender || undefined) as Student['gender'],
      bloodGroup: det.blood || undefined,
      email: det.email.trim() || undefined,
      address: det.address.trim() || undefined,
      photo: det.photo || undefined,
      motherName: det.mother.trim() || undefined, category: det.category || undefined, nationality: det.nationality.trim() || undefined,
      aadhaar: det.aadhaar || undefined, guardianPhone: det.gphone || undefined, session: det.session || undefined,
      prevQualification: det.pq || undefined, prevBoard: det.pb.trim() || undefined, prevYear: det.py || undefined, prevPercent: det.pp.trim() || undefined,
    })
    setEditing(false)
  }

  const remove = () => {
    const res = deleteStudent(s.id)
    if (!res.ok) return setDeleteError(res.reason ?? 'Could not delete this student.')
    nav('/students')
  }

  const collect = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ok) return
    const pid = collectPayment({ studentId: s.id, amount: amt, method, utr: method === 'UPI' ? utr.trim().toUpperCase() : undefined, note: note.trim() || undefined })
    nav(`/receipt/${pid}`)
  }

  const years = courseYears(course)
  const admitted = new Date(s.admissionDate)
  const NA = 'Not added'
  const info: Array<[string, string]> = [
    ['Registration no.', s.registrationNo || 'Not assigned'], ['College ID', collegeIdOf(s, college)],
    ['Father’s name', s.fatherName], ['Mother’s name', s.motherName ?? NA],
    ['Phone', s.phone], ['Parent / secondary mobile', s.guardianPhone ?? NA],
    ['Date of birth', s.dateOfBirth ? fmtDate(s.dateOfBirth) : NA], ['Gender', s.gender ?? NA],
    ['Email', s.email ?? NA], ['Blood group', s.bloodGroup ?? NA],
    ['Category', s.category ?? NA], ['Nationality', s.nationality ?? NA],
    ['Aadhaar', s.aadhaar ?? NA], ['Session', studentSession(s)],
    ['Last exam', [s.prevQualification, s.prevBoard].filter(Boolean).join(' · ') || NA], ['Passing year / marks', [s.prevYear, s.prevPercent].filter(Boolean).join(' · ') || NA],
    ['Course', course.name], ['College', college.name],
    ['Current year', `Year ${currentYear} of ${years}`], ['Batch', `${admitted.getFullYear()} – ${admitted.getFullYear() + years}`],
    ['Admission date', fmtDate(s.admissionDate)], ['Admitted via', mitra ? `College Mitra · ${mitra.name}` : 'Direct'],
  ]

  return (
    <>
      {isStaff && (
        <Link to="/students" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
          <ArrowLeft className="size-4" />Students
        </Link>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="p-6 lg:col-span-3">
          <div className="flex items-center gap-4">
            <Avatar name={s.name} src={s.photo} size={56} />
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-xl font-semibold tracking-tight">{s.name}</h1>
              <p className="mt-0.5 font-mono text-[13px] text-muted">{s.roll}</p>
            </div>
            {canEditIds && (
              <div className="flex shrink-0 gap-2">
                <Button variant="outline" size="sm" onClick={openEdit}><Pencil className="size-3.5" />Edit details</Button>
                <Button variant="danger" size="sm" onClick={() => { setDeleteError(''); setConfirmDelete(true) }}><Trash2 className="size-3.5" />Delete</Button>
              </div>
            )}
          </div>
          <dl className="mt-6 grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {info.map(([k, v]) => (
              <div key={k}><dt className="text-xs text-faint">{k}</dt><dd className="mt-0.5 text-sm font-medium">{v}</dd></div>
            ))}
          </dl>
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-xs text-faint">Residential address</p>
            <p className="mt-0.5 text-sm font-medium">{s.address ?? NA}</p>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-2">
          {status === 'paid' ? (
            <div className="mb-5 flex items-center gap-3 rounded-xl bg-mint-50 p-4 text-mint-700">
              <BadgeCheck className="size-6 shrink-0" />
              <div><p className="text-sm font-semibold">Payment Done</p><p className="text-xs opacity-80">All fees are paid in full.</p></div>
            </div>
          ) : (
            <p className="mb-5 text-sm text-muted">Fee due</p>
          )}
          <p className="text-3xl font-semibold tracking-tight tabular-nums">{money(status === 'paid' ? fee : due)}</p>
          <p className="mt-1 text-xs text-faint">{status === 'paid' ? 'total fee paid' : `remaining of ${money(fee)}`}</p>
          <div className="mt-5"><Progress value={(paid / (fee || 1)) * 100} /></div>
          <div className="mt-2 flex justify-between text-xs text-muted"><span>Paid {money(paid)}</span><span>{Math.round((paid / (fee || 1)) * 100)}%</span></div>
          <YearWiseFee years={courseYears(course)} fee={fee} paid={paid} currentYear={currentYear} payments={history} admissionDate={s.admissionDate} />

          <div className="mt-6 border-t border-line pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-faint">Receipts &amp; documents</p>
            <ul className="mt-2 space-y-1">
              <li>
                <button type="button" onClick={() => document.getElementById('payment-history')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className={docRow}>
                  <span className={docIcon}><ReceiptIcon className="size-4" /></span>
                  <span className="min-w-0 flex-1 text-left">
                    <span className="block text-[13.5px] font-medium text-night-900">Fee receipts</span>
                    <span className="block text-[11.5px] text-muted">{history.length ? `${history.length} receipt${history.length > 1 ? 's' : ''} · see history below` : 'No payment yet'}</span>
                  </span>
                  <ChevronRight className="size-4 text-faint transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </li>
              {application && (
                <li>
                  <Link to={`/application-receipt/${application.id}`} className={docRow}>
                    <span className={docIcon}><FileCheck2 className="size-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-medium text-night-900">Admission form receipt</span>
                      <span className="block text-[11.5px] text-muted">Acknowledgement of the filled form</span>
                    </span>
                    <ChevronRight className="size-4 text-faint transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                </li>
              )}
              {DOCUMENTS.filter((d) => isStaff || !d.staffOnly).map((d) => {
                const Icon = DOC_ICONS[d.type]
                return (
                  <li key={d.type}>
                    <Link to={`/students/${s.id}/document/${d.type}`} className={docRow}>
                      <span className={docIcon}><Icon className="size-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px] font-medium text-night-900">{d.title}</span>
                        <span className="block text-[11.5px] text-muted">{d.blurb}</span>
                      </span>
                      <ChevronRight className="size-4 text-faint transition-transform duration-200 group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        </Card>
      </div>

      {canCollect && due > 0 && (
        <Card className="mt-6 p-6">
          <h2 className="mb-4 text-sm font-semibold">Collect fee</h2>
          <form onSubmit={collect} className="grid gap-4 sm:grid-cols-[1fr_1fr_1fr_1.5fr_auto] sm:items-end">
            <Field label={`Amount (max ${money(due)})`}>
              <Input type="number" min={1} max={due} placeholder={String(due)} value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
            <Field label="Method">
              <Select value={method} onChange={(e) => setMethod(e.target.value as PayMethod)}>{METHODS.map((m) => <option key={m}>{m}</option>)}</Select>
            </Field>
            {method === 'UPI' && (
              <Field label="UTR number *">
                <Input value={utr} onChange={(e) => setUtr(e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 22))} placeholder="12-digit UTR" inputMode="text" autoComplete="off" />
              </Field>
            )}
            <Field label="Note (optional)"><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. 1st installment" /></Field>
            <Button type="submit" disabled={!ok || (method === 'UPI' && utr.trim().length < 12)}>Collect</Button>
          </form>
        </Card>
      )}

      <Card className="mt-6" id="payment-history">
        <h2 className="px-6 pt-5 text-sm font-semibold">Payment history</h2>
        {history.length === 0 ? <Empty>No payment received yet.</Empty> : (
          <Table>
            <thead><tr><Th>Receipt</Th><Th>Date</Th><Th className="hidden sm:table-cell">Method</Th><Th className="text-right">Amount</Th><Th className="w-px" /></tr></thead>
            <tbody>
              {history.map((p) => (
                <tr key={p.id}>
                  <Td className="font-mono text-[13px]">{p.receiptNo}</Td>
                  <Td className="whitespace-nowrap text-muted">{fmtDate(p.date)}</Td>
                  <Td className="hidden text-muted sm:table-cell">{p.method}{p.note && <span className="text-faint"> · {p.note}</span>}</Td>
                  <Td className="text-right font-medium tabular-nums">{money(p.amount)}</Td>
                  <Td>
                    <Link to={`/receipt/${p.id}`}>
                      <Button variant="outline" size="sm"><ReceiptIcon className="size-3.5" /><span className="hidden sm:inline">Receipt</span><span className="sr-only sm:hidden">Receipt</span></Button>
                    </Link>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this student?">
        <div className="space-y-4">
          <p className="text-sm leading-6 text-muted">
            <span className="font-semibold text-ink">{s.name}</span> ({s.roll}) will be removed
            {history.length > 0 ? `, along with ${history.length} payment record${history.length > 1 ? 's' : ''} and receipt${history.length > 1 ? 's' : ''}` : ''}. This cannot be undone.
          </p>
          {deleteError && <p className="text-sm text-rose-700" role="alert">{deleteError}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmDelete(false)}>Cancel</Button>
            <Button variant="danger" onClick={remove}><Trash2 className="size-4" />Delete student</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={editing} onClose={() => setEditing(false)} title="Edit student details" wide
        pinned={
          <div className="flex items-center gap-4">
            <Avatar name={s.name} src={det.photo || undefined} size={72} />
            <div>
              <p className="text-[13px] font-medium text-slate-600">Profile photo</p>
              <p className="mt-0.5 text-xs text-faint">JPG, PNG or WebP. Maximum 2 MB.</p>
              <div className="mt-2 flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => photoInput.current?.click()}><Camera className="size-3.5" />{det.photo ? 'Change photo' : 'Upload photo'}</Button>
                {det.photo && <Button type="button" variant="outline" size="sm" onClick={() => setDet({ ...det, photo: '' })}>Remove</Button>}
              </div>
              <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} className="hidden" />
            </div>
          </div>
        }
      >
        <form onSubmit={saveIds} className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700 sm:col-span-2">Student</p>
          <Field label="Full name *">
            <Input value={det.name} onChange={(e) => setDet({ ...det, name: e.target.value })} required />
          </Field>
          <Field label="Father’s name *">
            <Input value={det.father} onChange={(e) => setDet({ ...det, father: e.target.value })} required />
          </Field>
          <Field label="Mother’s name">
            <Input value={det.mother} onChange={(e) => setDet({ ...det, mother: e.target.value })} />
          </Field>
          <Field label="Category">
            <Select value={det.category} onChange={(e) => setDet({ ...det, category: e.target.value })}>
              <option value="">Not added</option>
              {['General', 'OBC', 'EBC', 'SC', 'ST', 'EWS'].map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Nationality">
            <Input value={det.nationality} onChange={(e) => setDet({ ...det, nationality: e.target.value })} />
          </Field>
          <Field label="Aadhaar number (12 digits)">
            <Input value={det.aadhaar} inputMode="numeric" maxLength={12} onChange={(e) => setDet({ ...det, aadhaar: e.target.value.replace(/\D/g, '') })} />
          </Field>
          <Field label="Parent / secondary mobile (10 digits)">
            <Input value={det.gphone} inputMode="numeric" maxLength={10} onChange={(e) => setDet({ ...det, gphone: cleanMobile(e.target.value) })} />
          </Field>
          <Field label="Phone (10 digits) *">
            <Input value={det.phone} inputMode="numeric" maxLength={10} onChange={(e) => setDet({ ...det, phone: cleanMobile(e.target.value) })} required />
          </Field>
          <Field label="Email (optional)">
            <EmailInput value={det.email} onChange={(v) => setDet({ ...det, email: v })} placeholder="name@gmail.com" />
          </Field>
          <Field label="Date of birth">
            <Input type="date" value={det.dob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDet({ ...det, dob: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Gender">
              <Select value={det.gender} onChange={(e) => setDet({ ...det, gender: e.target.value })}>
                <option value="">Not added</option>
                {['Male', 'Female', 'Other'].map((g) => <option key={g}>{g}</option>)}
              </Select>
            </Field>
            <Field label="Blood group">
              <Select value={det.blood} onChange={(e) => setDet({ ...det, blood: e.target.value })}>
                <option value="">Not added</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((g) => <option key={g}>{g}</option>)}
              </Select>
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Residential address">
              <textarea
                value={det.address} onChange={(e) => setDet({ ...det, address: e.target.value })} rows={3}
                className="w-full resize-none rounded-xl border border-[#aebdb4] bg-cream-50 px-3.5 py-2.5 text-[14.5px] font-medium text-night-900 outline-none transition-colors duration-150 hover:border-accent-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
              />
            </Field>
          </div>

          <p className="mt-2 border-t border-line pt-4 text-xs font-bold uppercase tracking-[0.14em] text-brand-700 sm:col-span-2">Admission</p>
          {user?.role === 'super_admin' && (
            <Field label="College">
              <Select
                value={det.collegeId} disabled={!!s.billId}
                onChange={(e) => {
                  const cid = e.target.value
                  setDet({ ...det, collegeId: cid, courseId: allCourses.find((k) => k.collegeId === cid)?.id ?? '', mitraId: '' })
                }}
              >
                {colleges.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
          )}
          <Field label="Course">
            <Select value={det.courseId} onChange={(e) => setDet({ ...det, courseId: e.target.value })}>
              {allCourses.filter((k) => k.collegeId === det.collegeId).map((k) => <option key={k.id} value={k.id}>{k.name} — {money(k.fee)}</option>)}
            </Select>
          </Field>
          <Field label="Admission session">
            <Select value={det.session} onChange={(e) => setDet({ ...det, session: e.target.value })}>
              {[...new Set([det.session, ...sessionOptions()].filter(Boolean))].map((x) => <option key={x} value={x}>{x}</option>)}
            </Select>
          </Field>
          <Field label="Admission date *">
            <Input type="date" value={det.admDate} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDet({ ...det, admDate: e.target.value })} required />
          </Field>
          <Field label="Admission through College Mitra">
            <Select value={det.mitraId} disabled={!!s.billId} onChange={(e) => setDet({ ...det, mitraId: e.target.value })}>
              <option value="">Direct admission</option>
              {allMitras.filter((m) => m.collegeIds.includes(det.collegeId)).map((m) => <option key={m.id} value={m.id}>{m.name} · {m.phone}</option>)}
            </Select>
          </Field>
          <Field label="Roll number *">
            <Input value={det.roll} onChange={(e) => setDet({ ...det, roll: e.target.value })} required />
          </Field>
          <Field label="College ID *">
            <Input value={det.cid} onChange={(e) => setDet({ ...det, cid: e.target.value })} required />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Registration number (from the university / board)">
              <Input value={det.reg} onChange={(e) => setDet({ ...det, reg: e.target.value })} placeholder="e.g. 2026-123456" autoFocus />
            </Field>
          </div>

          <p className="mt-2 border-t border-line pt-4 text-xs font-bold uppercase tracking-[0.14em] text-brand-700 sm:col-span-2">Previous qualification</p>
          <Field label="Last exam passed">
            <Select value={det.pq} onChange={(e) => setDet({ ...det, pq: e.target.value })}>
              <option value="">Not added</option>
              {['10th (Matric)', '12th (Intermediate)', 'Graduation', 'Post-graduation', 'Other'].map((x) => <option key={x}>{x}</option>)}
            </Select>
          </Field>
          <Field label="Board / university">
            <Input value={det.pb} onChange={(e) => setDet({ ...det, pb: e.target.value })} />
          </Field>
          <Field label="Passing year">
            <Input value={det.py} inputMode="numeric" maxLength={4} onChange={(e) => setDet({ ...det, py: e.target.value.replace(/\D/g, '') })} />
          </Field>
          <Field label="Percentage / grade">
            <Input value={det.pp} onChange={(e) => setDet({ ...det, pp: e.target.value })} />
          </Field>
          {idError && <p className="text-sm text-rose-700 sm:col-span-2" role="alert">{idError}</p>}
          <div className="flex justify-end gap-3 border-t border-line pt-4 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
            <Button type="submit" className="min-w-40">Save changes</Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
