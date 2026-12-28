import { ArrowLeft, Printer } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { useScope } from '../lib/hooks'
import { useStore } from '../lib/store'
import { affiliationName } from '../lib/affiliations'
import { amountInWords, fmtDate, money } from '../lib/utils'
import { PRINT_BTN, Button, Card, Empty } from '../components/ui'

export default function Receipt() {
  const { id } = useParams()
  const nav = useNavigate()
  const { rows, payments } = useScope()
  const all = useStore((s) => s.payments)

  const p = payments.find((x) => x.id === id)
  const row = rows.find((r) => r.student.id === p?.studentId)
  if (!p || !row) return <Card><Empty>Receipt not found, or you don’t have access.</Empty></Card>

  // balance after this payment = fee − everything received up to and including it
  const upTo = all
    .filter((x) => x.studentId === p.studentId && +new Date(x.date) <= +new Date(p.date))
    .reduce((s, x) => s + x.amount, 0)
  const balance = Math.max(row.fee - upTo, 0)

  const installment = all.filter((x) => x.studentId === p.studentId && +new Date(x.date) <= +new Date(p.date)).length
  const affiliation = affiliationName(row.college.affiliation)
  const details: Array<[string, string]> = [
    ['Received from', row.student.name], ['Father’s name', row.student.fatherName],
    ['Roll number', row.student.roll], ['Course', row.course.name],
    ['Payment mode', p.method], ['Receipt date', fmtDate(p.date)],
    ...(p.utr ? [['UTR number', p.utr] as [string, string]] : []),
  ]

  return (
    <>
      <div className="mb-5 flex items-center justify-between print:hidden">
        <button onClick={() => nav(-1)} className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-muted hover:text-ink">
          <ArrowLeft className="size-4" />Back
        </button>
        <Button className={PRINT_BTN} onClick={() => window.print()}><Printer className="size-4" />Print / Save as PDF</Button>
      </div>

      <Card className="mx-auto max-w-2xl border-[#c9d8cf] bg-[#dfe9e3] p-3 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <div className="rounded-xl border-2 border-[#6f9582] p-1 print:rounded-none">
          <div className="rounded-lg border border-[#6f9582]/50 bg-[#f1f6f3] px-6 py-7 sm:px-9 print:rounded-none">
            {/* letterhead */}
            <header className="text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Pandit Ujjwal Kumar Mishra Foundation</p>
              <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-semibold leading-tight text-night-900">{row.college.name}</h1>
              <p className="mt-1 text-[13px] text-muted">
                {[row.college.place, affiliation && `Affiliated to ${affiliation}`].filter(Boolean).join(' · ')}
              </p>
              <div className="mx-auto mt-4 flex items-center gap-3">
                <span className="h-px flex-1 bg-[#6f9582]/60" />
                <span className="text-[13px] font-bold uppercase tracking-[0.3em] text-[#0d4a33]">Fee Receipt</span>
                <span className="h-px flex-1 bg-[#6f9582]/60" />
              </div>
            </header>

            <div className="mt-5 flex items-start justify-between text-sm">
              <p><span className="text-muted">Receipt no.</span> <span className="ml-1 font-mono font-semibold text-night-900">{p.receiptNo}</span></p>
              <p><span className="text-muted">Date</span> <span className="ml-1 font-semibold text-night-900">{fmtDate(p.date)}</span></p>
            </div>

            <dl className="mt-5 grid gap-x-8 gap-y-4 border-y border-[#cfdcd4] py-5 sm:grid-cols-2">
              {details.map(([k, v]) => (
                <div key={k}><dt className="text-[11px] font-medium uppercase tracking-wide text-faint">{k}</dt><dd className="mt-0.5 text-sm font-semibold text-night-900">{v}</dd></div>
              ))}
            </dl>

            {/* particulars */}
            <table className="mt-5 w-full text-sm">
              <thead>
                <tr className="border-b border-[#6f9582]/70 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">
                  <th className="w-12 py-2 font-semibold">Sl.</th><th className="py-2 font-semibold">Particulars</th><th className="py-2 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[#cfdcd4]">
                  <td className="py-3 tabular-nums">1</td>
                  <td className="py-3">Course fee — instalment {installment}<span className="block text-xs text-muted">{row.course.name}</span></td>
                  <td className="py-3 text-right font-medium tabular-nums">{money(p.amount)}</td>
                </tr>
                <tr>
                  <td />
                  <td className="py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted">Total received</td>
                  <td className="py-3 text-right text-lg font-bold tabular-nums text-night-900">{money(p.amount)}</td>
                </tr>
              </tbody>
            </table>
            <p className="rounded-md bg-[#dde8e1] px-3 py-2 text-[13px] text-night-900">
              <span className="text-muted">Rupees in words:</span> <span className="font-semibold">{amountInWords(p.amount)}</span>
            </p>

            {/* account summary */}
            <div className="mt-5 grid grid-cols-3 gap-4 border-y border-[#cfdcd4] py-4 text-sm">
              <div><p className="text-[11px] uppercase tracking-wide text-faint">Total fee</p><p className="mt-0.5 font-semibold tabular-nums">{money(row.fee)}</p></div>
              <div><p className="text-[11px] uppercase tracking-wide text-faint">Paid till date</p><p className="mt-0.5 font-semibold tabular-nums">{money(upTo)}</p></div>
              <div><p className="text-[11px] uppercase tracking-wide text-faint">Balance due</p><p className={`mt-0.5 font-semibold tabular-nums ${balance > 0 ? 'text-[#8f2d3a]' : ''}`}>{balance === 0 ? 'Nil — Payment Done' : money(balance)}</p></div>
            </div>
            {balance > 0 && (
              <p className="mt-3 rounded-md border border-[#8f2d3a]/30 bg-[#8f2d3a]/5 px-3 py-2 text-[13px] font-semibold text-[#8f2d3a]">
                Status: PART PAYMENT - {money(balance)} due
              </p>
            )}
            {p.note && <p className="mt-3 text-xs text-muted">Note: {p.note}</p>}

            {/* signatures */}
            <div className="mt-12 flex items-end justify-between gap-6 text-xs text-muted">
              <div className="grid size-20 shrink-0 place-items-center rounded-full border border-dashed border-[#6f9582]/60 text-center text-[10px] uppercase leading-tight tracking-wide text-faint">Office<br />seal</div>
              <div className="flex gap-8 text-center">
                <span className="w-36 border-t border-[#3f6b55] pt-2">Received by</span>
                <span className="w-40 border-t border-[#3f6b55] pt-2 font-semibold text-night-900">Authorised signatory</span>
              </div>
            </div>
            <p className="mt-6 text-center text-[11px] text-faint">This is a computer-generated receipt. Valid with the college seal and authorised signature.</p>
          </div>
        </div>
      </Card>

      <p className="mt-4 text-center text-xs text-faint print:hidden">
        <Link to={`/students/${row.student.id}`} className="hover:underline">View {row.student.name}’s profile</Link>
      </p>
    </>
  )
}
