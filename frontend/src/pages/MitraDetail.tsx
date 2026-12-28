import { ArrowLeft, FileText } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import CreateBillModal from '../components/CreateBillModal'
import { useScope } from '../lib/hooks'
import { useStore } from '../lib/store'
import { commissionFor, fmtDate, money, unbilledFor } from '../lib/utils'
import { Avatar, Badge, Button, Card, Empty, PageHeader, Stat, Table, Td, Th } from '../components/ui'
import { ruleLabel } from './Mitras'

export default function MitraDetail() {
  const { id } = useParams()
  const { user, rows, isStaff } = useScope()
  const { mitras, bills, payments, markBillPaid } = useStore()
  const [billOpen, setBillOpen] = useState(false)

  const m = mitras.find((x) => x.id === id)
  // a Mitra may only open their own page; a college admin only Mitras of their college
  const allowed = !!m && (isStaff
    ? user!.role === 'super_admin' || m.collegeIds.includes(user!.collegeId ?? '')
    : user?.mitraId === m.id)
  if (!m || !allowed) return <Card><Empty>Mitra not found, or you don’t have access.</Empty></Card>

  const adm = rows.filter((r) => r.student.mitraId === m.id)
  const myBills = bills.filter((b) => b.mitraId === m.id)
  const eligible = unbilledFor(m, adm.map((r) => r.student), payments)
  const toBill = eligible.reduce((s, x) => s + x.amount, 0)
  const billedLine = (sid: string) => myBills.flatMap((b) => b.lines).find((l) => l.studentId === sid)

  const paidTotal = myBills.filter((b) => b.status === 'paid').reduce((s, b) => s + b.total, 0)

  return (
    <>
      {isStaff && (
        <Link to="/mitra" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink print:hidden">
          <ArrowLeft className="size-4" />College Mitra
        </Link>
      )}

      <PageHeader
        title={m.name}
        sub={<span className="inline-flex items-center gap-2"><Avatar name={m.name} size={20} />{m.phone} · {ruleLabel(m)}</span>}
        action={isStaff && (
          <Button disabled={!eligible.length} onClick={() => setBillOpen(true)}>
            <FileText className="size-4" />Create bill {toBill > 0 && `· ${money(toBill)} ready`}
          </Button>
        )}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Admissions" value={adm.length} />
        <Stat label="Ready to bill" value={money(toBill)} hint={`${eligible.length} students paid`} />
        <Stat label="Billed so far" value={money(myBills.reduce((s, b) => s + b.total, 0))} />
        <Stat label="Settled" value={money(paidTotal)} />
      </div>

      <Card className="mt-6">
        <h2 className="px-6 pt-5 text-sm font-semibold">Admissions</h2>
        {adm.length === 0 ? <Empty>No admissions yet.</Empty> : (
          <Table>
            <thead><tr><Th>Student</Th><Th>Course</Th><Th className="text-right">Fee paid</Th><Th className="text-right">Commission</Th><Th>Bill</Th></tr></thead>
            <tbody>
              {adm.map((r) => {
                const line = billedLine(r.student.id)
                return (
                  <tr key={r.student.id}>
                    <Td><span className="font-medium">{r.student.name}</span><span className="block font-mono text-xs text-muted">{r.student.roll}</span></Td>
                    <Td className="text-muted">{r.course.name} · {r.college.short}</Td>
                    <Td className="text-right tabular-nums">{money(r.paid)}</Td>
                    <Td className="text-right tabular-nums">{r.paid > 0 ? money(line?.amount ?? commissionFor(m, r.paid)) : '—'}</Td>
                    <Td>
                      {line ? <Badge tone="brand">Billed</Badge>
                        : r.paid > 0 ? <Badge tone="amber">Ready to bill</Badge>
                        : <Badge>Awaiting fee</Badge>}
                    </Td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        )}
      </Card>

      <Card className="mt-6">
        <h2 className="px-6 pt-5 text-sm font-semibold">Bills</h2>
        {myBills.length === 0 ? <Empty>No bill generated yet.</Empty> : (
          <Table>
            <thead><tr><Th>Bill no.</Th><Th>Date</Th><Th className="text-right">Students</Th><Th className="text-right">Total</Th><Th>Status</Th><Th /></tr></thead>
            <tbody>
              {myBills.map((b) => (
                <tr key={b.id}>
                  <Td className="font-mono text-[13px]">{b.billNo}</Td>
                  <Td className="text-muted">{fmtDate(b.date)}</Td>
                  <Td className="text-right tabular-nums">{b.lines.length}</Td>
                  <Td className="text-right font-medium tabular-nums">{money(b.total)}</Td>
                  <Td><Badge tone={b.status === 'paid' ? 'mint' : 'amber'}>{b.status === 'paid' ? 'Paid' : 'Unpaid'}</Badge></Td>
                  <Td>
                    <div className="flex justify-end gap-2">
                      {isStaff && b.status === 'unpaid' && <Button variant="outline" size="sm" onClick={() => markBillPaid(b.id)}>Mark paid</Button>}
                      <Link to={`/bill/${b.id}`}><Button variant="outline" size="sm">View</Button></Link>
                      {b.status === 'paid' && <Link to={`/bill-receipt/${b.id}`}><Button variant="outline" size="sm">Receipt</Button></Link>}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      {isStaff && <CreateBillModal open={billOpen} onClose={() => setBillOpen(false)} mitras={[m]} mitraId={m.id} />}
    </>
  )
}
