import { ArrowLeft, Printer } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { useScope } from '../lib/hooks'
import { useStore } from '../lib/store'
import { amountInWords, fmtDate, money } from '../lib/utils'
import { PRINT_BTN, Button, Card, Empty, Table, Td, Th } from '../components/ui'

/** Payment receipt for a Mitra commission bill, available once the bill is marked paid. */
export default function BillReceipt() {
  const { id } = useParams()
  const nav = useNavigate()
  const { user, isStaff } = useScope()
  const { bills, mitras, students, courses } = useStore()

  const b = bills.find((x) => x.id === id)
  const m = mitras.find((x) => x.id === b?.mitraId)
  if (!b || !m || (!isStaff && user?.mitraId !== m.id)) return <Card><Empty>Receipt not found, or you don’t have access.</Empty></Card>
  if (b.status !== 'paid') {
    return <Card><Empty>This bill is not paid yet. The receipt is available once it is marked paid. <Link to={`/bill/${b.id}`} className="underline">View bill</Link></Empty></Card>
  }

  return (
    <>
      <div className="mb-5 flex items-center justify-between print:hidden">
        <button onClick={() => nav(-1)} className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" />Back</button>
        <Button className={PRINT_BTN} onClick={() => window.print()}><Printer className="size-4" />Print / Save as PDF</Button>
      </div>

      <Card className="mx-auto max-w-2xl p-8 sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0">
        <div className="flex items-start justify-between border-b border-line pb-6">
          <div>
            <p className="text-xl font-semibold tracking-tight">Payment Receipt</p>
            <p className="mt-0.5 text-sm text-muted">College Mitra commission paid</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-faint">Receipt no.</p>
            <p className="font-mono text-sm font-semibold">{b.receiptNo ?? '—'}</p>
          </div>
        </div>

        <dl className="grid gap-x-8 gap-y-5 py-6 sm:grid-cols-2">
          <div><dt className="text-xs text-faint">Paid to</dt><dd className="mt-0.5 text-sm font-medium">{m.name}</dd></div>
          <div><dt className="text-xs text-faint">Phone</dt><dd className="mt-0.5 text-sm font-medium">{m.phone}</dd></div>
          <div><dt className="text-xs text-faint">Against bill</dt><dd className="mt-0.5 font-mono text-sm font-medium">{b.billNo}</dd></div>
          <div><dt className="text-xs text-faint">Bill date</dt><dd className="mt-0.5 text-sm font-medium">{fmtDate(b.date)}</dd></div>
          <div><dt className="text-xs text-faint">Paid on</dt><dd className="mt-0.5 text-sm font-medium">{b.paidDate ? fmtDate(b.paidDate) : '—'}</dd></div>
          <div><dt className="text-xs text-faint">Students covered</dt><dd className="mt-0.5 text-sm font-medium">{b.lines.length}</dd></div>
        </dl>

        <div className="rounded-xl bg-brand-50 p-5">
          <p className="text-xs text-brand-700">Amount paid</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-brand-700 tabular-nums">{money(b.total)}</p>
          <p className="mt-1 text-xs text-brand-700/80">{amountInWords(b.total)}</p>
        </div>

        <Table>
          <thead><tr><Th className="px-0">Student</Th><Th>Course</Th><Th className="px-0 text-right">Commission</Th></tr></thead>
          <tbody>
            {b.lines.map((l) => {
              const s = students.find((x) => x.id === l.studentId)
              const course = courses.find((c) => c.id === s?.courseId)
              return (
                <tr key={l.studentId}>
                  <Td className="px-0"><span className="font-medium">{s?.name}</span><span className="block font-mono text-xs text-muted">{s?.roll}</span></Td>
                  <Td className="text-muted">{course?.name}</Td>
                  <Td className="px-0 text-right tabular-nums">{money(l.amount)}</Td>
                </tr>
              )
            })}
          </tbody>
        </Table>

        <div className="mt-14 flex justify-between text-xs text-faint">
          <span>This is a computer-generated receipt.</span>
          <span className="border-t border-slate-300 px-6 pt-2 text-muted">Authorised signatory</span>
        </div>
      </Card>
    </>
  )
}
