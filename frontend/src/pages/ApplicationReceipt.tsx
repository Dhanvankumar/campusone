import { ArrowLeft, Printer } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { affiliationName } from '../lib/affiliations'
import { useStore } from '../lib/store'
import { collegeIdOf, fmtDate } from '../lib/utils'
import { PRINT_BTN, Avatar, Button, Card, Empty } from '../components/ui'

/**
 * Acknowledgement printed after an admission form is filled: proves the application was received.
 * Works without signing in (the applicant prints it from the "Application saved" screen).
 */
export default function ApplicationReceipt() {
  const { id } = useParams()
  const nav = useNavigate()
  const { admissionApplications: apps, colleges, courses, students, mitras } = useStore()

  const a = apps.find((x) => x.id === id)
  const college = colleges.find((c) => c.name === a?.institution)
  const course = courses.find((c) => c.collegeId === college?.id && c.name === a?.course)
  const student = students.find((s) => s.id === a?.studentId)
  const mitra = mitras.find((m) => m.id === a?.mitraId)

  if (!a) {
    return (
      <div className="min-h-dvh bg-[#e8efeb] p-6">
        <Card className="mx-auto max-w-md"><Empty>This application receipt was not found in this browser.</Empty></Card>
        <p className="mt-4 text-center"><Link to="/" className="text-sm font-medium text-[#0d4a33] hover:underline">Back to home</Link></p>
      </div>
    )
  }

  const affiliation = affiliationName(college?.affiliation)
  const rows: Array<[string, string]> = [
    ['Applicant name', a.applicantName], ['Father / guardian', a.guardianName],
    ['Mother’s name', a.motherName || '—'], ['Date of birth', a.dateOfBirth ? fmtDate(a.dateOfBirth) : '—'],
    ['Gender', a.gender || '—'], ['Category', a.category || '—'],
    ['Mobile', a.phone], ['Parent / secondary mobile', a.guardianPhone || '—'],
    ['Email', a.email || '—'], ['Admission session', a.session || '—'],
    ['Institution', a.institution], ['Course', a.course],
    ['Applied through', mitra ? `College Mitra · ${mitra.name}` : 'Direct'],
    ['Applied on', fmtDate(a.submittedAt)],
  ]
  if (student) {
    rows.push(['Roll number', student.roll], ['College ID', collegeIdOf(student, college)])
  }

  return (
    <div className="min-h-dvh bg-[#e8efeb] px-4 py-6 print:bg-white print:p-0 sm:px-8">
      <div className="mx-auto mb-5 flex max-w-3xl items-center justify-between print:hidden">
        <button type="button" onClick={() => nav(-1)} className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-muted hover:text-ink">
          <ArrowLeft className="size-4" />Back
        </button>
        <Button className={PRINT_BTN} onClick={() => window.print()}><Printer className="size-4" />Print / Save as PDF</Button>
      </div>

      <Card className="mx-auto max-w-3xl border-[#c9d8cf] bg-[#dfe9e3] p-3 [print-color-adjust:exact] print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none [-webkit-print-color-adjust:exact]">
        <div className="rounded-xl border-2 border-[#6f9582] p-1 print:rounded-none">
          <div className="rounded-lg border border-[#6f9582]/50 bg-[#f1f6f3] px-5 py-5 sm:px-8 print:rounded-none">
            <header className="text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Pandit Ujjwal Kumar Mishra Foundation</p>
              <h1 className="mt-1 font-[family-name:var(--font-display)] text-[24px] font-semibold leading-tight text-night-900">{college?.name ?? a.institution}</h1>
              <p className="text-[12px] text-muted">{[college?.place, affiliation && `Affiliated to ${affiliation}`].filter(Boolean).join(' · ')}</p>
              <div className="mx-auto mt-3 flex items-center gap-3">
                <span className="h-px flex-1 bg-[#6f9582]/60" />
                <span className="text-[13px] font-bold uppercase tracking-[0.3em] text-[#0d4a33]">Admission Application Receipt</span>
                <span className="h-px flex-1 bg-[#6f9582]/60" />
              </div>
            </header>

            <div className="mt-4 flex items-start justify-between gap-4 text-sm">
              <div>
                <p><span className="text-muted">Reference no.</span> <span className="ml-1 font-mono font-semibold text-night-900">{a.id}</span></p>
                <p className="mt-1"><span className="text-muted">Date</span> <span className="ml-1 font-semibold text-night-900">{fmtDate(a.submittedAt)}</span></p>
              </div>
              <Avatar name={a.applicantName} src={a.profilePicture} size={76} />
            </div>

            <dl className="mt-4 grid gap-x-8 gap-y-2.5 border-y border-[#cfdcd4] py-4 sm:grid-cols-2">
              {rows.map(([k, v]) => (
                <div key={k}><dt className="text-[11px] font-medium uppercase tracking-wide text-faint">{k}</dt><dd className="text-sm font-semibold text-night-900">{v}</dd></div>
              ))}
              <div className="sm:col-span-2"><dt className="text-[11px] font-medium uppercase tracking-wide text-faint">Residential address</dt><dd className="text-sm font-semibold text-night-900">{a.address}</dd></div>
            </dl>

            {(a.prevQualification || a.prevBoard || a.prevYear || a.prevPercent) && (
              <p className="mt-3 text-[13px] text-night-900">
                <span className="text-muted">Previous qualification:</span>{' '}
                <span className="font-semibold">{[a.prevQualification, a.prevBoard, a.prevYear, a.prevPercent].filter(Boolean).join(' · ')}</span>
              </p>
            )}

            <p className="mt-3 rounded-md bg-[#dde8e1] px-3 py-2 text-[13px] leading-5 text-night-900">
              {student
                ? <>Admission confirmed{course ? <> for <b>{course.name}</b></> : null}. This receipt acknowledges the application form; fee receipts are issued separately on payment.</>
                : <>Your application has been received{course ? <> for <b>{course.name}</b></> : null}. This is an acknowledgement only and is not a confirmation of admission. Please keep this reference number.</>}
            </p>

            <div className="mt-8 flex items-end justify-between gap-6 text-xs text-muted">
              <div className="grid size-16 shrink-0 place-items-center rounded-full border border-dashed border-[#6f9582]/60 text-center text-[10px] uppercase leading-tight tracking-wide text-faint">Office<br />seal</div>
              <div className="flex gap-8 text-center">
                <span className="w-36 border-t border-[#3f6b55] pt-2">Applicant’s signature</span>
                <span className="w-40 border-t border-[#3f6b55] pt-2 font-semibold text-night-900">Authorised signatory</span>
              </div>
            </div>
            <p className="mt-3 text-center text-[11px] text-faint">This is a computer-generated receipt. Valid with the college seal and authorised signature.</p>
          </div>
        </div>
      </Card>
    </div>
  )
}
