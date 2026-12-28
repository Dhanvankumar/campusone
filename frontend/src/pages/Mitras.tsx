import { FileText, Plus, Receipt, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useScope } from '../lib/hooks'
import { useStore } from '../lib/store'
import type { Mitra } from '../lib/types'
import { MOBILE_RE, cleanMobile, cn, fmtDate, money, sessionOptions, studentSession, unbilledFor } from '../lib/utils'
import CreateBillModal from '../components/CreateBillModal'
import { Avatar, Badge, Button, Card, EmailInput, Empty, Field, Input, Modal, PageHeader, Select, Table, Td, Th } from '../components/ui'

export const ruleLabel = (m: Mitra) =>
  m.commissionType === 'percent' ? `${m.commissionValue}% of fee received` : `${money(m.commissionValue)} per admission`

export default function Mitras({ view = 'mitra' }: { view?: 'mitra' | 'bills' }) {
  const { user } = useScope()
  const { mitras, students, payments, bills, colleges, courses, addMitra, markBillPaid } = useStore()
  const [college, setCollege] = useState('all')
  const [session, setSession] = useState('all')
  const [mitraSel, setMitraSel] = useState('all')
  const tab = view
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'all' | 'unpaid' | 'paid'>('all')
  const [open, setOpen] = useState(false)
  const [billOpen, setBillOpen] = useState(false)
  const [billFor, setBillFor] = useState<string | undefined>() // Mitra preselected from a row of the Mitra list
  const [f, setF] = useState({ name: '', phone: '', email: '', commissionType: 'percent' as Mitra['commissionType'], commissionValue: '10', collegeIds: [] as string[] })

  const mine = user?.role === 'super_admin' ? mitras : mitras.filter((m) => m.collegeIds.includes(user?.collegeId ?? ''))

  const data = useMemo(() => mine.map((m) => {
    const adm = students.filter((s) => s.mitraId === m.id && (user?.role === 'super_admin' || s.collegeId === user?.collegeId))
    return {
      m, admissions: adm.length,
      toBill: unbilledFor(m, adm, payments).reduce((s, x) => s + x.amount, 0),
      billed: bills.filter((b) => b.mitraId === m.id).reduce((s, b) => s + b.total, 0),
    }
  }), [mine, students, payments, bills, user])

  const needle = q.trim().toLowerCase()
  const inCollege = (m: Mitra) => college === 'all' || m.collegeIds.includes(college)
  const shown = data.filter(({ m }) => inCollege(m) && (!needle
    || m.name.toLowerCase().includes(needle) || m.phone.includes(needle)
    || m.collegeIds.some((id) => colleges.find((c) => c.id === id)?.short.toLowerCase().includes(needle))))

  const mineIds = new Set(mine.map((m) => m.id))
  // sessions (admission year, Apr to Mar) of the students on each bill
  const sessionsOfBill = (b: (typeof bills)[number]) => [...new Set(b.lines.map((l) => {
    const s = students.find((x) => x.id === l.studentId)
    return s ? studentSession(s) : ''
  }).filter(Boolean))].sort()
  const billRows = bills
    .filter((b) => mineIds.has(b.mitraId))
    .map((b) => ({ b, m: mitras.find((x) => x.id === b.mitraId)!, sessions: sessionsOfBill(b) }))
    .filter(({ b, m, sessions }) => (college === 'all' || b.lines.some((l) => students.find((x) => x.id === l.studentId)?.collegeId === college)) && (status === 'all' || b.status === status)
      && (session === 'all' || sessions.includes(session))
      && (mitraSel === 'all' || m.id === mitraSel)
      && (!needle || b.billNo.toLowerCase().includes(needle) || m.name.toLowerCase().includes(needle) || m.phone.includes(needle)
        || (b.receiptNo ?? '').toLowerCase().includes(needle)
        || sessions.some((x) => x.includes(needle))
        || b.lines.some((l) => {
          const s = students.find((x) => x.id === l.studentId)
          if (!s) return false
          const col = colleges.find((c) => c.id === s.collegeId)
          const k = courses.find((c) => c.id === s.courseId)?.name ?? ''
          return `${s.name} ${s.roll} ${k} ${col?.name ?? ''} ${col?.short ?? ''}`.toLowerCase().includes(needle)
        })))
  // Linked filters: each dropdown only offers what still fits the other choices (Mitra, college, session)
  const scoped = students.filter((s) => s.mitraId && mineIds.has(s.mitraId) && (user?.role === 'super_admin' || s.collegeId === user?.collegeId))
  const fits = (s: (typeof students)[number], o: { mitra?: string; college?: string; session?: string }) =>
    (!o.mitra || o.mitra === 'all' || s.mitraId === o.mitra)
    && (!o.college || o.college === 'all' || s.collegeId === o.college)
    && (!o.session || o.session === 'all' || studentSession(s) === o.session)
  const mitraOptions = mine.filter((m) => (college === 'all' || m.collegeIds.includes(college))
    && (session === 'all' || scoped.some((s) => fits(s, { mitra: m.id, college, session }))))
  const collegeOptions = colleges.filter((c) => (mitraSel === 'all' ? mine.some((m) => m.collegeIds.includes(c.id)) : (mine.find((m) => m.id === mitraSel)?.collegeIds.includes(c.id) ?? false))
    && (session === 'all' || scoped.some((s) => fits(s, { mitra: mitraSel, college: c.id, session }))))
  // every session from 2010-11 up to the current one, newest first; always the full list
  const allSessions = sessionOptions()
  // a choice that no longer fits the others goes back to "All"
  useEffect(() => {
    if (mitraSel !== 'all' && !mitraOptions.some((m) => m.id === mitraSel)) setMitraSel('all')
    if (college !== 'all' && !collegeOptions.some((c) => c.id === college)) setCollege('all')
  })
  const filtersOn = college !== 'all' || session !== 'all' || mitraSel !== 'all' || status !== 'all' || q !== ''
  const clearFilters = () => { setCollege('all'); setSession('all'); setMitraSel('all'); setStatus('all'); setQ('') }

  const toggle = (id: string) =>
    setF((v) => ({ ...v, collegeIds: v.collegeIds.includes(id) ? v.collegeIds.filter((x) => x !== id) : [...v.collegeIds, id] }))
  const valid = f.name.trim() && MOBILE_RE.test(f.phone) && Number(f.commissionValue) > 0 && f.collegeIds.length > 0

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    addMitra({ name: f.name.trim(), phone: f.phone, email: f.email.trim() || undefined, commissionType: f.commissionType, commissionValue: Number(f.commissionValue), collegeIds: f.collegeIds })
    setOpen(false)
    setF({ name: '', phone: '', email: '', commissionType: 'percent', commissionValue: '10', collegeIds: [] })
  }

  return (
    <>
      <PageHeader
        title={tab === 'bills' ? 'Demand bills' : 'College Mitra'}
        sub={tab === 'bills' ? 'Commission bills raised for College Mitra, and their payment receipts.' : 'Members who bring admissions — and the bills raised for them.'}
        action={
          <div className="flex flex-wrap items-center gap-3">
            {tab === 'bills' && (
              <Select value={mitraSel} onChange={(e) => setMitraSel(e.target.value)} className="w-56!" aria-label="Filter by College Mitra">
                <option value="all">All College Mitra</option>
                {mitraOptions.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </Select>
            )}
            <Select value={college} onChange={(e) => setCollege(e.target.value)} className="w-56!" aria-label="Filter by college">
              <option value="all">All colleges</option>
              {collegeOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            {tab === 'bills' && (
              <Select value={session} onChange={(e) => setSession(e.target.value)} className="w-52!" aria-label="Filter by session">
                <option value="all">All sessions</option>
                {allSessions.map((x) => <option key={x} value={x}>Session {x}</option>)}
              </Select>
            )}
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
              <Input
                value={q} onChange={(e) => setQ(e.target.value)} type="search"
                placeholder={tab === 'mitra' ? 'Search Mitra, phone, college…' : 'Search bill, Mitra, student, course…'}
                className="w-64 pl-9 sm:w-80!"
              />
            </label>
            {tab === 'bills' && filtersOn && (
              <button type="button" onClick={clearFilters} className="cursor-pointer text-sm font-semibold text-[#0d4a33] underline-offset-4 hover:underline">Clear filters</button>
            )}
            {tab === 'bills'
              ? <Button onClick={() => { setBillFor(undefined); setBillOpen(true) }}><Plus className="size-4" />Create bill</Button>
              : <Button onClick={() => setOpen(true)}><Plus className="size-4" />Add Mitra</Button>}
          </div>
        }
      />

      {tab === 'bills' && (
        <div className="mb-4 inline-flex rounded-xl border border-line bg-white p-1">
          {(['all', 'unpaid', 'paid'] as const).map((s) => (
            <button
              key={s} type="button" onClick={() => setStatus(s)}
              className={cn('cursor-pointer rounded-lg px-4 py-1.5 text-sm capitalize transition-colors duration-200',
                status === s ? 'bg-brand-50 font-medium text-brand-700' : 'text-muted hover:text-ink')}
            >{s}</button>
          ))}
        </div>
      )}

      {tab === 'bills' ? (
        <Card>
          {billRows.length === 0 ? <Empty>{needle || status !== 'all' || session !== 'all' || mitraSel !== 'all' ? 'No bills match your search.' : 'No demand bill yet. Use “Create bill”, choose a Mitra and add the students.'}</Empty> : (
            <Table>
              <thead><tr><Th>Bill no.</Th><Th>Mitra</Th><Th>Date</Th><Th>Session</Th><Th className="text-right">Students</Th><Th className="text-right">Amount</Th><Th>Status</Th><Th /></tr></thead>
              <tbody>
                {billRows.map(({ b, m, sessions }) => (
                  <tr key={b.id} className="hover:bg-canvas/60">
                    <Td className="font-mono text-[13px]">{b.billNo}</Td>
                    <Td><Link to={`/mitra/${m.id}`} className="font-medium hover:underline">{m.name}</Link><span className="block text-xs text-muted">{m.phone} · {m.collegeIds.map((id) => colleges.find((c) => c.id === id)?.short).join(', ')}</span></Td>
                    <Td className="text-muted">{fmtDate(b.date)}</Td>
                    <Td className="text-muted">{sessions.join(', ') || '—'}</Td>
                    <Td className="text-right tabular-nums">{b.lines.length}</Td>
                    <Td className="text-right font-medium tabular-nums">{money(b.total)}</Td>
                    <Td>
                      <Badge tone={b.status === 'paid' ? 'mint' : 'amber'}>{b.status === 'paid' ? 'Paid' : 'Unpaid'}</Badge>
                      {b.paidDate && <span className="mt-0.5 block text-xs text-muted">{fmtDate(b.paidDate)}</span>}
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-2">
                        {b.status === 'unpaid' && <Button variant="outline" size="sm" onClick={() => markBillPaid(b.id)}>Mark paid</Button>}
                        <Link to={`/bill/${b.id}`}><Button variant="outline" size="sm">View bill</Button></Link>
                        {b.status === 'paid' && <Link to={`/bill-receipt/${b.id}`}><Button size="sm"><Receipt className="size-3.5" />Receipt</Button></Link>}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      ) : (
      <Card>
        {/* demand bill option, above the Billed column */}
        <div className="flex justify-end border-b border-line px-4 py-3">
          <Button variant="outline" size="sm" onClick={() => { setBillFor(undefined); setBillOpen(true) }}>
            <FileText className="size-3.5" />Demand bill
          </Button>
        </div>
        {shown.length === 0 ? <Empty>{needle ? 'No Mitra matches your search.' : 'No College Mitra yet.'}</Empty> : (
          <Table>
            <thead><tr><Th>Mitra</Th><Th>Commission</Th><Th>Colleges</Th><Th className="text-right">Admissions</Th><Th className="text-right">To bill</Th><Th className="text-right">Billed</Th></tr></thead>
            <tbody>
              {shown.map(({ m, admissions, toBill, billed }) => (
                <tr key={m.id} className="hover:bg-canvas/60">
                  <Td>
                    <Link to={`/mitra/${m.id}`} className="flex items-center gap-3">
                      <Avatar name={m.name} size={32} />
                      <span><span className="block font-medium">{m.name}</span><span className="block text-xs text-muted">{m.phone}</span></span>
                    </Link>
                  </Td>
                  <Td className="text-muted">{ruleLabel(m)}</Td>
                  <Td className="text-muted">{m.collegeIds.map((id) => colleges.find((c) => c.id === id)?.short).join(', ')}</Td>
                  <Td className="text-right tabular-nums">{admissions}</Td>
                  <Td className="text-right">{toBill > 0 ? <Badge tone="amber">{money(toBill)}</Badge> : <span className="text-faint">—</span>}</Td>
                  <Td className="text-right tabular-nums">{money(billed)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      )}

      <CreateBillModal open={billOpen} onClose={() => { setBillOpen(false); setBillFor(undefined) }} mitras={mine} mitraId={billFor} />

      <Modal open={open} onClose={() => setOpen(false)} title="Add College Mitra">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Name"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus required /></Field>
          <Field label="Phone (10 digits)"><Input value={f.phone} inputMode="numeric" maxLength={10} onChange={(e) => setF({ ...f, phone: cleanMobile(e.target.value) })} required /></Field>
          <Field label="Gmail address (optional)"><EmailInput value={f.email} onChange={(v) => setF({ ...f, email: v })} placeholder="name@gmail.com" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Commission type">
              <Select value={f.commissionType} onChange={(e) => setF({ ...f, commissionType: e.target.value as Mitra['commissionType'] })}>
                <option value="percent">Percent of fee</option><option value="fixed">Fixed per admission</option>
              </Select>
            </Field>
            <Field label={f.commissionType === 'percent' ? 'Percent (%)' : 'Amount (₹)'}>
              <Input type="number" min={1} value={f.commissionValue} onChange={(e) => setF({ ...f, commissionValue: e.target.value })} />
            </Field>
          </div>
          <Field label="Works with">
            <div className="flex flex-wrap gap-2">
              {colleges.map((c) => (
                <button
                  type="button" key={c.id} onClick={() => toggle(c.id)}
                  className={cn('cursor-pointer rounded-full border px-3 py-1.5 text-[13px] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md',
                    f.collegeIds.includes(c.id) ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line text-muted hover:bg-canvas')}
                >{c.name}</button>
              ))}
            </div>
          </Field>
          <Button type="submit" className="w-full" disabled={!valid}>Add Mitra</Button>
        </form>
      </Modal>
    </>
  )
}
