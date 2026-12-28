import { ArrowLeft, Printer } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { affiliationName } from '../lib/affiliations'
import { useScope, type Row } from '../lib/hooks'
import { collegeIdOf, fmtDate, money } from '../lib/utils'
import { PRINT_BTN, Button, Card, Empty, Field, Input, Select } from '../components/ui'

export type DocType = 'id-card' | 'bonafide' | 'character' | 'slc' | 'no-dues'

export const DOCUMENTS: { type: DocType; title: string; short: string; staffOnly: boolean; blurb: string }[] = [
  { type: 'id-card', title: 'ID card', short: 'ID', staffOnly: false, blurb: 'Student identity card' },
  { type: 'bonafide', title: 'Bonafide certificate', short: 'BON', staffOnly: true, blurb: 'Proof of enrolment' },
  { type: 'character', title: 'Character certificate (CLC)', short: 'CLC', staffOnly: true, blurb: 'Conduct & character' },
  { type: 'slc', title: 'Leaving certificate (SLC)', short: 'SLC', staffOnly: true, blurb: 'On leaving the college' },
  { type: 'no-dues', title: 'No-dues certificate', short: 'NDC', staffOnly: true, blurb: 'Fee clearance' },
]

const today = () => fmtDate(new Date().toISOString())

/** Same official letterhead as the fee receipt, in the soft gold tint. */
function Sheet({ row, title, refNo, watermark, children }: { row: Row; title: string; refNo: string; watermark?: string; children: ReactNode }) {
  const affiliation = affiliationName(row.college.affiliation)
  return (
    <Card className="mx-auto max-w-2xl border-[#c9d8cf] bg-[#dfe9e3] p-3 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <div className="rounded-xl border-2 border-[#6f9582] p-1 print:rounded-none">
        <div className="relative overflow-hidden rounded-lg border border-[#6f9582]/50 bg-[#f1f6f3] px-6 py-8 sm:px-10 print:rounded-none">
          {watermark && (
            <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center print:hidden" aria-hidden="true">
              <span className="-rotate-[24deg] rounded-xl border-4 border-[#b4233a]/45 px-5 py-2 text-center text-2xl font-extrabold uppercase leading-tight tracking-[0.12em] text-[#b4233a]/45 sm:text-3xl">{watermark}</span>
            </div>
          )}
          <header className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Pandit Ujjwal Kumar Mishra Foundation</p>
            <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-semibold leading-tight text-night-900">{row.college.name}</h1>
            <p className="mt-1 text-[13px] text-muted">{[row.college.place, affiliation && `Affiliated to ${affiliation}`].filter(Boolean).join(' · ')}</p>
            <div className="mx-auto mt-4 flex items-center gap-3">
              <span className="h-px flex-1 bg-[#6f9582]/60" />
              <span className="text-[13px] font-bold uppercase tracking-[0.3em] text-[#0d4a33]">{title}</span>
              <span className="h-px flex-1 bg-[#6f9582]/60" />
            </div>
          </header>
          <div className="mt-5 flex items-start justify-between text-sm">
            <p><span className="text-muted">Ref. no.</span> <span className="ml-1 font-mono font-semibold text-night-900">{refNo}</span></p>
            <p><span className="text-muted">Date</span> <span className="ml-1 font-semibold text-night-900">{today()}</span></p>
          </div>
          {children}
          <div className="mt-14 flex items-end justify-between gap-6 text-xs text-muted">
            <div className="grid size-20 shrink-0 place-items-center rounded-full border border-dashed border-[#6f9582]/60 text-center text-[10px] uppercase leading-tight tracking-wide text-faint">Office<br />seal</div>
            <span className="w-48 border-t border-[#3f6b55] pt-2 text-center font-semibold text-night-900">Principal / Authorised signatory</span>
          </div>
          <p className="mt-6 text-center text-[11px] text-faint">This is a computer-generated document. Valid with the college seal and authorised signature.</p>
        </div>
      </div>
    </Card>
  )
}

const Em = ({ children }: { children: ReactNode }) => <span className="font-semibold text-night-900">{children}</span>
const Para = ({ children }: { children: ReactNode }) => <p className="mt-6 text-justify text-[15px] leading-8 text-night-900/90">{children}</p>

function Detail({ items }: { items: Array<[string, string]> }) {
  return (
    <dl className="mt-6 grid gap-x-8 gap-y-4 border-y border-[#cfdcd4] py-5 sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k}><dt className="text-[11px] font-medium uppercase tracking-wide text-faint">{k}</dt><dd className="mt-0.5 text-sm font-semibold text-night-900">{v}</dd></div>
      ))}
    </dl>
  )
}

export default function StudentDocument() {
  const { id, type } = useParams()
  const nav = useNavigate()
  const { rows, isStaff } = useScope()
  const [conduct, setConduct] = useState('Good')
  const [leaving, setLeaving] = useState(new Date().toISOString().slice(0, 10))
  const [reason, setReason] = useState('')

  const row = rows.find((r) => r.student.id === id)
  const doc = DOCUMENTS.find((d) => d.type === type)
  if (!row || !doc) return <Card><Empty>Document not found, or you don’t have access.</Empty></Card>
  if (doc.staffOnly && !isStaff) return <Card><Empty>Only college staff can issue this document.</Empty></Card>

  const { student: s, course, college, fee, paid, due } = row
  const refNo = `${s.roll}/${doc.short}/${new Date().getFullYear()}`
  const blocked = (doc.type === 'no-dues' || doc.type === 'slc') && due > 0

  return (
    <>
      <div className="mb-5 flex items-center justify-between print:hidden">
        <button onClick={() => nav(-1)} className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" />Back</button>
        <Button className={PRINT_BTN} onClick={() => window.print()} disabled={doc.type === 'no-dues' && due > 0}><Printer className="size-4" />Print / Save as PDF</Button>
      </div>

      {(doc.type === 'character' || doc.type === 'slc') && (
        <Card className="mx-auto mb-5 grid max-w-2xl gap-4 p-5 sm:grid-cols-3 print:hidden">
          <Field label="Conduct">
            <Select value={conduct} onChange={(e) => setConduct(e.target.value)}>
              {['Excellent', 'Very good', 'Good', 'Satisfactory'].map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
          {doc.type === 'slc' && (
            <>
              <Field label="Date of leaving"><Input type="date" value={leaving} onChange={(e) => setLeaving(e.target.value)} /></Field>
              <Field label="Reason for leaving"><Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Course completed" /></Field>
            </>
          )}
        </Card>
      )}

      {blocked && (
        <p className="mx-auto mb-5 max-w-2xl rounded-xl border border-[#bcd3c6] bg-[#fff4d6] px-4 py-3 text-sm text-[#7a4a05] print:hidden" role="alert">
          {s.name} still has {money(due)} fee due. {doc.type === 'no-dues' ? 'A no-dues certificate cannot be issued until the fee is cleared.' : 'Please clear the dues before issuing a leaving certificate.'}{' '}
          <Link to={`/students/${s.id}`} className="font-semibold underline">Collect fee</Link>
        </p>
      )}

      {doc.type === 'id-card' && (
        <div className="mx-auto w-full max-w-[26rem] overflow-hidden rounded-2xl border-2 border-[#6f9582] bg-[#f1f6f3] shadow-lg print:shadow-none" style={{ aspectRatio: '1.586' }}>
          <div className="bg-night-900 px-4 py-2.5 text-center">
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#bcd3c6]">Pandit Ujjwal Kumar Mishra Foundation</p>
            <p className="mt-0.5 font-[family-name:var(--font-display)] text-[15px] font-semibold leading-tight text-white">{college.name}</p>
          </div>
          <div className="flex gap-4 p-4">
            <div className="grid h-28 w-24 shrink-0 place-items-center rounded-md border border-dashed border-[#6f9582]/70 bg-white text-center text-[10px] uppercase tracking-wide text-faint">Photo</div>
            <div className="min-w-0 flex-1 text-[12px] leading-5">
              <p className="font-[family-name:var(--font-display)] text-[18px] font-semibold leading-tight text-night-900">{s.name}</p>
              <p className="mt-1 font-mono text-[12px] font-semibold text-[#0d4a33]">{s.roll}</p>
              <p className="mt-2 text-muted">College ID: <Em>{collegeIdOf(s, college)}</Em></p>
              {s.registrationNo && <p className="text-muted">Reg. no.: <Em>{s.registrationNo}</Em></p>}
              <p className="text-muted">Course: <Em>{course.name}</Em></p>
              <p className="text-muted">S/o: <Em>{s.fatherName}</Em></p>
              <p className="text-muted">Phone: <Em>{s.phone}</Em></p>
            </div>
          </div>
          <div className="mx-4 flex items-end justify-between border-t border-[#6f9582]/40 pt-1.5 text-[9.5px] text-muted">
            <span>Issued {today()}</span>
            <span className="font-semibold text-night-900">Principal</span>
          </div>
        </div>
      )}

      {doc.type === 'bonafide' && (
        <Sheet row={row} title="Bonafide Certificate" refNo={refNo}>
          <Para>
            This is to certify that <Em>{s.name}</Em>, son/daughter of <Em>{s.fatherName}</Em>, bearing roll number <Em>{s.roll}</Em>{s.registrationNo && <>, registration number <Em>{s.registrationNo}</Em></>},
            is a bonafide student of <Em>{college.name}</Em>, enrolled in the course <Em>{course.name}</Em> since <Em>{fmtDate(s.admissionDate)}</Em>.
          </Para>
          <Para>This certificate is issued on request of the student for whatever purpose it may be required.</Para>
        </Sheet>
      )}

      {doc.type === 'character' && (
        <Sheet row={row} title="Character Certificate" refNo={refNo}>
          <Para>
            This is to certify that <Em>{s.name}</Em>, son/daughter of <Em>{s.fatherName}</Em>, roll number <Em>{s.roll}</Em>, is a student of
            <Em> {college.name}</Em> in the course <Em>{course.name}</Em>, admitted on <Em>{fmtDate(s.admissionDate)}</Em>.
          </Para>
          <Para>To the best of our knowledge, the conduct and character of the student have been <Em>{conduct.toLowerCase()}</Em>.</Para>
        </Sheet>
      )}

      {doc.type === 'slc' && (
        <Sheet row={row} title="Leaving Certificate" refNo={refNo}>
          <Detail items={[
            ['Name of student', s.name], ['Father’s name', s.fatherName],
            ['Roll number', s.roll], ['Course', course.name],
            ['Registration no.', s.registrationNo || '—'], ['College ID', collegeIdOf(s, college)],
            ['Date of admission', fmtDate(s.admissionDate)], ['Date of leaving', leaving ? fmtDate(leaving) : '—'],
            ['Conduct', conduct], ['Reason for leaving', reason.trim() || '—'],
            ['Fee status', due > 0 ? `${money(due)} due` : 'All dues cleared'],
          ]} />
          <Para>This is to certify that the above-named student studied at <Em>{college.name}</Em> and has left the college on the date stated above.</Para>
        </Sheet>
      )}

      {doc.type === 'no-dues' && (
        <Sheet row={row} title="No-Dues Certificate" refNo={refNo} watermark={due > 0 ? `Not issued · ${money(due)} due` : undefined}>
          <Detail items={[
            ['Name of student', s.name], ['Roll number', s.roll],
            ['Course', course.name], ['Total fee', money(fee)],
            ['Fee paid', money(paid)], ['Balance', due > 0 ? money(due) : 'Nil'],
          ]} />
          <Para>
            This is to certify that <Em>{s.name}</Em> has paid the full course fee of <Em>{money(fee)}</Em> and has <Em>no dues</Em> pending against
            <Em> {college.name}</Em> as on <Em>{today()}</Em>.
          </Para>
        </Sheet>
      )}
    </>
  )
}
