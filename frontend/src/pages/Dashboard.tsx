import { ArrowUpRight, Clock3, GraduationCap, Sparkles, TrendingUp, Users, Wallet } from 'lucide-react'
import { Link } from 'react-router'
import { useMemo } from 'react'
import { isDemoId } from '../lib/demo'
import { Avatar, Badge, Button, Card, Empty, Table, Td, Th } from '../components/ui'
import { useScope } from '../lib/hooks'
import { useStore } from '../lib/store'
import { fmtDate, money, unbilledFor } from '../lib/utils'

export default function Dashboard() {
  const { rows, payments, user } = useScope()
  const { mitras, students, payments: allPayments, loadDemoData, removeDemoData } = useStore()
  const hasDemo = students.some((s) => isDemoId(s.id))

  const totals = useMemo(() => {
    const fee = rows.reduce((s, r) => s + r.fee, 0)
    const paid = rows.reduce((s, r) => s + r.paid, 0)
    return { fee, paid, due: fee - paid, done: rows.filter((r) => r.status === 'paid').length }
  }, [rows])

  const byCourse = useMemo(() => {
    const m = new Map<string, { name: string; college: string; paid: number; fee: number }>()
    for (const r of rows) {
      const e = m.get(r.course.id) ?? { name: r.course.name, college: r.college.short, paid: 0, fee: 0 }
      e.paid += r.paid
      e.fee += r.fee
      m.set(r.course.id, e)
    }
    return [...m.values()].sort((a, b) => b.paid - a.paid)
  }, [rows])

  const recent = useMemo(
    () => [...payments].sort((a, b) => +new Date(b.date) - +new Date(a.date)).slice(0, 6),
    [payments],
  )

  const mitraDue = useMemo(
    () => mitras
      .map((m) => ({ m, due: unbilledFor(m, students, allPayments).reduce((s, x) => s + x.amount, 0) }))
      .filter((x) => x.due > 0)
      .sort((a, b) => b.due - a.due),
    [mitras, students, allPayments],
  )

  const nameOf = (id: string) => rows.find((r) => r.student.id === id)?.student.name ?? '—'
  const collectionRate = Math.round((totals.paid / (totals.fee || 1)) * 100)
  const stats = [
    { label: 'Total students', value: rows.length, note: `${totals.done} fully paid`, icon: Users, tone: 'bg-brand-50 text-brand-700', to: '/students?view=list' },
    { label: 'Total fee', value: money(totals.fee), note: 'Across active enrollments', icon: GraduationCap, tone: 'bg-accent-50 text-accent-700', to: undefined },
    { label: 'Collected', value: money(totals.paid), note: `${collectionRate}% of total fees`, icon: TrendingUp, tone: 'bg-teal-50 text-teal-600', to: undefined },
    { label: 'Pending', value: money(totals.due), note: 'Fees yet to be collected', icon: Clock3, tone: 'bg-rose-50 text-rose-700', to: undefined },
  ]

  return (
    <div className="space-y-6">
      <section className="relative isolate overflow-hidden rounded-[28px] bg-night-900 px-6 py-7 text-white shadow-xl shadow-night-900/10 sm:px-8 sm:py-8 lg:px-10">
        <div className="absolute -right-14 -top-28 -z-10 size-80 rounded-full border border-white/10" />
        <div className="absolute right-8 top-8 -z-10 size-48 rounded-full bg-accent-500/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 -z-10 h-24 w-1/2 bg-gradient-to-t from-night-800/80 to-transparent" />
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_260px]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-300">
              <Sparkles className="size-3.5" /> Campus overview
            </span>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-[38px]">
              Welcome back, {user?.name.split(' ')[0]}.
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
              Your campus at a glance — track student fees, collections and the latest activity.
            </p>
            <Link
              to="/students"
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-accent-500 px-5 text-sm font-semibold text-night-900 shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-accent-400"
            >
              View students <ArrowUpRight className="size-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-300">Collection rate</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight">{collectionRate}%</p>
              </div>
              <span className="grid size-10 place-items-center rounded-xl bg-accent-500/15 text-accent-300">
                <Wallet className="size-5" />
              </span>
            </div>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-accent-400 transition-all" style={{ width: `${Math.min(collectionRate, 100)}%` }} />
            </div>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="text-slate-400">Collected</span>
              <span className="font-medium text-slate-200">{money(totals.paid)}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Fee summary">
        {stats.map(({ label, value, note, icon: Icon, tone, to }) => {
          const card = (
            <Card className={`group p-5 hover:-translate-y-1.5 hover:shadow-[0_2px_6px_rgba(10,12,16,0.06),0_26px_50px_-14px_rgba(10,12,16,0.28)] ${to ? 'cursor-pointer' : ''}`}>
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium text-muted">{label}</p>
                <span className={`grid size-10 place-items-center rounded-xl ${tone}`}>
                  <Icon className="size-[18px]" />
                </span>
              </div>
              <p className="mt-4 text-[25px] font-semibold tracking-tight text-night-900 tabular-nums">{value}</p>
              <p className="mt-1 flex items-center justify-between text-xs text-faint">
                <span>{note}</span>
                {to && <span className="inline-flex items-center gap-0.5 font-semibold text-brand-700">View list <ArrowUpRight className="size-3.5" /></span>}
              </p>
            </Card>
          )
          // the Total students card opens the full student list, newest admission first
          return to
            ? <Link key={label} to={to} aria-label={`${label}: open the student list`} className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">{card}</Link>
            : <div key={label}>{card}</div>
        })}      </section>

      <section className="grid gap-6 xl:grid-cols-5">
        <Card className="p-5 sm:p-6 xl:col-span-3">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-night-900">Collection by course</h2>
              <p className="mt-1 text-xs text-muted">Compare fees collected across courses</p>
            </div>
            <Badge tone="brand">Course-wise</Badge>
          </div>
          {byCourse.length === 0 ? <Empty>No course data yet.</Empty> : (
            <div className="space-y-5">
              {byCourse.slice(0, 6).map((c) => (
                <div key={c.name + c.college}>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <p className="text-sm font-semibold text-night-900">
                      {c.name} <span className="ml-1 text-xs font-medium text-faint">· {c.college}</span>
                    </p>
                    <p className="text-xs tabular-nums text-muted">
                      <span className="font-semibold text-night-900">{money(c.paid)}</span> / {money(c.fee)}
                    </p>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-500 transition-all"
                      style={{ width: `${Math.min((c.paid / (c.fee || 1)) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 sm:p-6 xl:col-span-2">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-night-900">Mitra commissions</h2>
              <p className="mt-1 text-xs text-muted">Ready to be billed</p>
            </div>
            <span className="grid size-10 place-items-center rounded-xl bg-accent-50 text-accent-700">
              <Wallet className="size-[18px]" />
            </span>
          </div>
          {mitraDue.length === 0 ? <Empty>Nothing to bill right now.</Empty> : (
            <ul className="divide-y divide-line">
              {mitraDue.slice(0, 5).map(({ m, due }) => (
                <li key={m.id}>
                  <Link to={`/mitra/${m.id}`} className="group flex items-center gap-3 py-3 transition">
                    <Avatar name={m.name} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-night-900 group-hover:text-brand-700">{m.name}</span>
                      <span className="mt-0.5 block text-xs text-muted">Commission due</span>
                    </span>
                    <Badge tone="amber">{money(due)}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link to="/mitra" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-night-900">
            View all Mitra <ArrowUpRight className="size-3.5" />
          </Link>
        </Card>
      </section>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-night-900">Recent payments</h2>
            <p className="mt-1 text-xs text-muted">The latest fee activity across your campus</p>
          </div>
          <Link to="/students" className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-50">
            All students <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
        {recent.length === 0 ? <Empty>No payments yet.</Empty> : (
          <Table>
            <thead>
              <tr><Th>Receipt</Th><Th>Student</Th><Th>Method</Th><Th>Date</Th><Th className="text-right">Amount</Th></tr>
            </thead>
            <tbody>
              {recent.map((p) => (
                <tr key={p.id} className="transition-colors hover:bg-canvas/80">
                  <Td><Link className="font-mono text-[12px] font-medium text-brand-700 hover:underline" to={`/receipt/${p.id}`}>{p.receiptNo}</Link></Td>
                  <Td>
                    <Link to={`/students/${p.studentId}`} className="flex items-center gap-2.5 hover:text-brand-700">
                      <Avatar name={nameOf(p.studentId)} size={30} />
                      <span className="font-medium">{nameOf(p.studentId)}</span>
                    </Link>
                  </Td>
                  <Td><Badge tone="slate">{p.method}</Badge></Td>
                  <Td className="text-muted">{fmtDate(p.date)}</Td>
                  <Td className="text-right font-semibold tabular-nums text-night-900">{money(p.amount)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {user?.role === 'super_admin' && (
        <Card className="flex flex-col gap-3 border-[#cfdcd4] bg-[#e8efeb] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-night-900">Sample data</h2>
            <p className="mt-0.5 text-xs text-muted">
              {hasDemo
                ? 'Sample students, College Mitra and payments are loaded. Your own entries are not touched; removing deletes only the samples.'
                : 'Add a few sample students, College Mitra and payments to try the screens. You can remove them in one click.'}
            </p>
          </div>
          {hasDemo ? (
            <Button variant="outline" onClick={() => { if (window.confirm('Remove all sample data? Your own entries stay.')) removeDemoData() }}>Remove sample data</Button>
          ) : (
            <Button onClick={loadDemoData}>Add sample data</Button>
          )}
        </Card>
      )}
    </div>
  )
}
