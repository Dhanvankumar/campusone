import { ArrowLeft, Printer, Receipt } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { useScope } from '../lib/hooks'
import { useStore } from '../lib/store'
import { amountInWords, fmtDate, money } from '../lib/utils'
import { PRINT_BTN, Button, Card, Empty } from '../components/ui'

export default function Bill() {
  const { id } = useParams()
  const nav = useNavigate()
  const { user, isStaff } = useScope()
  const { bills, mitras, students, courses, colleges } = useStore()

  const b = bills.find((x) => x.id === id)
  const m = mitras.find((x) => x.id === b?.mitraId)
  if (!b || !m || (!isStaff && user?.mitraId !== m.id)) return <Card><Empty>Bill not found, or you don’t have access.</Empty></Card>

  const paid = b.status === 'paid'
  const rate = m.commissionType === 'percent' ? `${m.commissionValue}% of the fee received` : `${money(m.commissionValue)} per admission`
  const totalReceived = b.lines.reduce((s, l) => s + l.paid, 0)
  const collegeNames = [...new Set(b.lines.map((l) => {
    const s = students.find((x) => x.id === l.studentId)
    return colleges.find((c) => c.id === s?.collegeId)?.name
  }).filter(Boolean))] as string[]

  return (
    <>
      <div className="mb-5 flex items-center justify-between print:hidden">
        <button onClick={() => nav(-1)} className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" />Back</button>
        <div className="flex gap-2">
          {paid && <Link to={`/bill-receipt/${b.id}`}><Button variant="outline"><Receipt className="size-4" />View receipt</Button></Link>}
          <Button className={PRINT_BTN} onClick={() => window.print()}><Printer className="size-4" />Print / Save as PDF</Button>
        </div>
      </div>

      <Card className="mx-auto max-w-3xl border-[#c9d8cf] bg-[#dfe9e3] p-3 [print-color-adjust:exact] print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none [-webkit-print-color-adjust:exact]">
        <div className="rounded-xl border-2 border-[#6f9582] p-1 print:rounded-none">
          <div className="relative overflow-hidden rounded-lg border border-[#6f9582]/50 bg-[#f1f6f3] px-5 py-4 sm:px-7 print:rounded-none">
            {/* paid / unpaid stamp */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute right-8 top-28 -rotate-12 rounded-lg border-[3px] px-5 py-1.5 text-2xl font-extrabold uppercase tracking-[0.2em] opacity-[0.16] ${paid ? 'border-[#0d4a33] text-[#0d4a33]' : 'border-[#8f2d3a] text-[#8f2d3a]'}`}
            >
              {paid ? 'Paid' : 'Unpaid'}
            </span>

            {/* letterhead */}
            <header className="text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Hajipur · Vaishali · Bihar</p>
              <h1 className="mt-1 font-[family-name:var(--font-display)] text-[23px] font-semibold leading-tight text-night-900">Pandit Ujjwal Kumar Mishra Foundation</h1>
              {collegeNames.length > 0 && <p className="text-[12px] text-muted">{collegeNames.join(' · ')}</p>}
              <div className="mx-auto mt-2.5 flex items-center gap-3">
                <span className="h-px flex-1 bg-[#6f9582]/60" />
                <span className="text-[13px] font-bold uppercase tracking-[0.3em] text-[#0d4a33]">Commission Bill</span>
                <span className="h-px flex-1 bg-[#6f9582]/60" />
              </div>
            </header>

            <div className="mt-3 flex items-start justify-between text-sm">
              <p><span className="text-muted">Bill no.</span> <span className="ml-1 font-mono font-semibold text-night-900">{b.billNo}</span></p>
              <p><span className="text-muted">Date</span> <span className="ml-1 font-semibold text-night-900">{fmtDate(b.date)}</span></p>
            </div>

            <dl className="mt-3 grid gap-x-6 gap-y-2 border-y border-[#cfdcd4] py-3 sm:grid-cols-4">
              <div><dt className="text-[11px] font-medium uppercase tracking-wide text-faint">Billed to (College Mitra)</dt><dd className="text-sm font-semibold text-night-900">{m.name}</dd></div>
              <div><dt className="text-[11px] font-medium uppercase tracking-wide text-faint">Mobile</dt><dd className="text-sm font-semibold text-night-900">{m.phone}</dd></div>
              <div><dt className="text-[11px] font-medium uppercase tracking-wide text-faint">Commission rate</dt><dd className="text-sm font-semibold text-night-900">{rate}</dd></div>
              <div><dt className="text-[11px] font-medium uppercase tracking-wide text-faint">Status</dt><dd className="text-sm font-semibold text-night-900">{paid ? `Paid${b.paidDate ? ` on ${fmtDate(b.paidDate)}` : ''}` : 'Payment pending'}</dd></div>
            </dl>

            {/* particulars */}
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="border-b border-[#6f9582]/70 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">
                  <th className="w-10 py-2 font-semibold">Sl.</th>
                  <th className="py-2 font-semibold">Student</th>
                  <th className="py-2 font-semibold">Course</th>
                  <th className="py-2 text-right font-semibold">Fee received</th>
                  <th className="py-2 text-right font-semibold">Commission</th>
                </tr>
              </thead>
              <tbody>
                {b.lines.map((l, i) => {
                  const s = students.find((x) => x.id === l.studentId)
                  const course = courses.find((c) => c.id === s?.courseId)
                  return (
                    <tr key={l.studentId} className="border-b border-[#cfdcd4]">
                      <td className="py-1.5 tabular-nums">{i + 1}</td>
                      <td className="py-1.5"><span className="font-medium">{s?.name}</span><span className="ml-2 font-mono text-xs text-muted">{s?.roll}</span></td>
                      <td className="py-1.5 text-muted">{course?.name}</td>
                      <td className="py-1.5 text-right tabular-nums">{money(l.paid)}</td>
                      <td className="py-1.5 text-right font-medium tabular-nums">{money(l.amount)}</td>
                    </tr>
                  )
                })}
                <tr>
                  <td />
                  <td className="py-2 text-xs font-semibold uppercase tracking-wide text-muted" colSpan={2}>Total ({b.lines.length} admission{b.lines.length > 1 ? 's' : ''})</td>
                  <td className="py-2 text-right font-semibold tabular-nums">{money(totalReceived)}</td>
                  <td className="py-2 text-right text-lg font-bold tabular-nums text-night-900">{money(b.total)}</td>
                </tr>
              </tbody>
            </table>
            <p className="rounded-md bg-[#dde8e1] px-3 py-1.5 text-[13px] text-night-900">
              <span className="text-muted">Total payable in words:</span> <span className="font-semibold">{amountInWords(b.total)}</span>
            </p>

            {/* signatures */}
            <div className="mt-7 flex items-end justify-between gap-6 text-xs text-muted">
              <div className="grid size-16 shrink-0 place-items-center rounded-full border border-dashed border-[#6f9582]/60 text-center text-[10px] uppercase leading-tight tracking-wide text-faint">Office<br />seal</div>
              <div className="flex gap-8 text-center">
                <span className="w-36 border-t border-[#3f6b55] pt-2">Received by</span>
                <span className="w-40 border-t border-[#3f6b55] pt-2 font-semibold text-night-900">Authorised signatory</span>
              </div>
            </div>
            <p className="mt-3 text-center text-[11px] text-faint">This is a computer-generated bill. Valid with the foundation seal and authorised signature.</p>
          </div>
        </div>
      </Card>
    </>
  )
}
