import { useMemo, useState, type ReactNode } from 'react'
import type { Row } from '../lib/hooks'
import type { FeeStatus, Payment } from '../lib/types'
import { money } from '../lib/utils'
import { Card, Select } from './ui'

/* Visual overview of the students in scope. Plain HTML/CSS marks: one hue for magnitude,
   status colours (paid / partial / pending) reserved for fee state, every mark has a hover tooltip. */

const BRAND = '#0d4a33'
const STATUS: { id: FeeStatus; label: string; color: string }[] = [
  { id: 'paid', label: 'Payment done', color: '#0d4a33' },
  { id: 'partial', label: 'Partial', color: '#c4a25c' },
  { id: 'pending', label: 'Pending', color: '#8f2d3a' },
]

const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0)
const compact = (n: number) => (n >= 10_000_000 ? `₹${(n / 10_000_000).toFixed(1)}Cr` : n >= 100_000 ? `₹${(n / 100_000).toFixed(1)}L` : money(n))

function Tip({ children }: { children: ReactNode }) {
  return (
    <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-night-900 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100">
      {children}
    </span>
  )
}

function Panel({ title, sub, children, className }: { title: string; sub?: string; children: ReactNode; className?: string }) {
  return (
    <Card className={`p-5 ${className ?? ''}`}>
      <h3 className="text-[15px] font-semibold text-night-900">{title}</h3>
      {sub && <p className="mt-0.5 text-xs text-faint">{sub}</p>}
      <div className="mt-4">{children}</div>
    </Card>
  )
}

/** Horizontal bars, one row per category (identity on the label, magnitude on the bar). */
function BarList({ items, unit = 'students' }: { items: { label: string; value: number; note?: string }[]; unit?: string }) {
  const max = Math.max(...items.map((i) => i.value), 1)
  const total = items.reduce((s, i) => s + i.value, 0)
  if (!items.length) return <p className="text-sm text-faint">No data yet.</p>
  return (
    <ul className="space-y-3" role="list">
      {items.map((i) => (
        <li key={i.label} className="group relative">
          <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px]">
            <span className="truncate font-medium text-night-900">{i.label}</span>
            <span className="shrink-0 tabular-nums text-muted">{i.value}</span>
          </div>
          <div className="h-2.5 rounded-full bg-cream-200/70">
            <div
              className="h-full rounded-full transition-all duration-300 group-hover:brightness-125"
              style={{ width: `${Math.max((i.value / max) * 100, 2)}%`, backgroundColor: BRAND }}
            />
          </div>
          <Tip>{i.label}: {i.value} {unit} · {pct(i.value, total)}%{i.note ? ` · ${i.note}` : ''}</Tip>
        </li>
      ))}
    </ul>
  )
}

/** Donut with the total in the middle and a ruled legend. Hovering a slice or a row shows that part in the centre. */
function Donut({ parts, format = (n: number) => String(n), caption, percentOnly = false }: {
  parts: { label: string; value: number; color: string }[]; format?: (n: number) => string; caption: string; percentOnly?: boolean
}) {
  const [hover, setHover] = useState<number | null>(null)
  const total = parts.reduce((s, p) => s + p.value, 0)
  const R = 52, C = 2 * Math.PI * R, GAP = parts.filter((p) => p.value > 0).length > 1 ? 3 : 0
  let offset = 0
  const active = hover === null ? null : parts[hover]!

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
      <div className="relative size-40 shrink-0" role="img" aria-label={parts.map((p) => `${p.label} ${format(p.value)}`).join(', ')}>
        <svg viewBox="0 0 140 140" className="size-full -rotate-90">
          <circle cx="70" cy="70" r={R} fill="none" stroke="#e3e9e5" strokeWidth="14" />
          {parts.map((p, i) => {
            const len = total ? (p.value / total) * C : 0
            const seg = (
              <circle
                key={p.label} cx="70" cy="70" r={R} fill="none" stroke={p.color}
                strokeWidth={hover === i ? 18 : 14}
                strokeDasharray={`${Math.max(len - GAP, 0)} ${C}`} strokeDashoffset={-offset}
                className="cursor-pointer transition-all duration-300"
                opacity={hover === null || hover === i ? 1 : 0.35}
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
              />
            )
            offset += len
            return seg
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <p className="font-[family-name:var(--font-display)] text-[26px] font-semibold leading-none text-night-900 tabular-nums">
            {percentOnly ? `${pct((active ?? parts[0]!).value, total)}%` : active ? format(active.value) : format(total)}
          </p>
          <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">
            {percentOnly ? (active ?? parts[0]!).label : active ? active.label : caption}
          </p>
        </div>
      </div>

      <ul className="w-full min-w-0 flex-1 divide-y divide-line/70">
        {parts.map((p, i) => (
          <li
            key={p.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
            className="flex cursor-default items-center gap-3 py-2.5 text-[13.5px] transition-opacity duration-200 first:pt-0 last:pb-0"
            style={{ opacity: hover === null || hover === i ? 1 : 0.5 }}
          >
            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: p.color }} />
            <span className="flex-1 text-muted">{p.label}</span>
            {percentOnly
              ? <span className="font-semibold tabular-nums text-night-900">{pct(p.value, total)}%</span>
              : <>
                  <span className="font-semibold tabular-nums text-night-900">{format(p.value)}</span>
                  <span className="w-10 text-right text-xs tabular-nums text-faint">{pct(p.value, total)}%</span>
                </>}
          </li>
        ))}
      </ul>
    </div>
  )
}

const METRICS = {
  admissions: { label: 'New admissions', unit: 'admissions' },
  collected: { label: 'Fee collected', unit: '' },
  receipts: { label: 'Payments received', unit: 'payments' },
} as const
type MetricId = keyof typeof METRICS
const RANGES = [{ days: 14, label: 'Last 14 days' }, { days: 30, label: 'Last 30 days' }, { days: 90, label: 'Last 90 days' }]

const ordinal = (n: number) => `${n}${[, 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] ?? 'th'}`
const dayLabel = (d: Date) => `${ordinal(d.getDate())} ${d.toLocaleString('en-IN', { month: 'short' })}`
const DAY = 86_400_000

/** Smooth area plot with hover crosshair + tooltip. Shared by "Analysis" and "New admissions". */
function AreaPlot({ series, fmt, unit, id, className = '' }: {
  series: { label: string; value: number }[]; fmt: (v: number) => string; unit: string; id: string; className?: string
}) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 1000, H = 240, TOP = 28, BASE = 6
  const max = Math.max(...series.map((p) => p.value), 1)
  const total = series.reduce((s, p) => s + p.value, 0)
  const x = (i: number) => (series.length === 1 ? W / 2 : (i / (series.length - 1)) * W)
  const y = (v: number) => H - BASE - (v / max) * (H - TOP - BASE)
  const line = series.map((p, i) => {
    if (i === 0) return `M${x(0)},${y(p.value)}`
    const mx = (x(i - 1) + x(i)) / 2
    return `C${mx},${y(series[i - 1]!.value)} ${mx},${y(p.value)} ${x(i)},${y(p.value)}`
  }).join(' ')
  const step = Math.ceil(series.length / 7)
  const hp = hover === null ? null : series[hover]!

  return (
    <div className={`rounded-xl border border-line bg-white px-6 pb-3 pt-4 ${className}`}>
      <div
        className="relative h-56 cursor-crosshair"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect()
          setHover(Math.min(series.length - 1, Math.max(0, Math.round(((e.clientX - b.left) / b.width) * (series.length - 1)))))
        }}
        role="img" aria-label={series.map((p) => `${p.label} ${fmt(p.value)}`).join(', ')}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <defs>
            <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={BRAND} stopOpacity="0.38" />
              <stop offset="100%" stopColor={BRAND} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <path d={`${line} L${x(series.length - 1)},${H} L${x(0)},${H} Z`} fill={`url(#${id}-fill)`} />
          <path d={line} fill="none" stroke={BRAND} strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={0} y2={H} stroke={BRAND} strokeOpacity="0.25" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
        </svg>

        {hp && hover !== null && (
          <>
            <span
              className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
              style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(hp.value) / H) * 100}%`, backgroundColor: BRAND }}
            />
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-night-900 px-2.5 py-1.5 text-xs text-white shadow-lg"
              style={{ left: `${Math.min(Math.max((x(hover) / W) * 100, 6), 94)}%`, top: `calc(${(y(hp.value) / H) * 100}% - 12px)` }}
            >
              <p className="font-semibold">{hp.label}</p>
              <p className="mt-0.5 flex items-center gap-1.5"><span className="size-2 rounded-sm" style={{ backgroundColor: '#6fcf97' }} />{fmt(hp.value)}{unit && ` ${unit}`}</p>
            </div>
          </>
        )}
      </div>

      <div className="relative mt-2 h-5 text-xs font-medium text-muted">
        {series.map((p, i) => (i % step === 0 || i === series.length - 1) && (i === series.length - 1 || series.length - 1 - i >= step * 0.6) ? (
          <span key={i} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${(x(i) / W) * 100}%` }}>{p.label}</span>
        ) : null)}
      </div>
      {total === 0 && <p className="pb-1 pt-2 text-center text-xs text-faint">No activity in this period.</p>}
    </div>
  )
}

/** Smooth area chart over time with a metric dropdown and a hover readout. */
function Analysis({ rows, payments }: { rows: Row[]; payments: Payment[] }) {
  const [metric, setMetric] = useState<MetricId>('admissions')
  const [range, setRange] = useState(30)

  const series = useMemo(() => {
    const size = range === 90 ? 7 : 1
    const n = Math.ceil(range / size)
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const points = Array.from({ length: n }, (_, i) => ({
      label: dayLabel(new Date(+today - (n - 1 - i) * size * DAY)), value: 0,
    }))
    const add = (iso: string, amount: number) => {
      const d = new Date(iso); d.setHours(0, 0, 0, 0)
      const ago = Math.round((+today - +d) / DAY)
      if (ago < 0 || ago >= range) return
      points[n - 1 - Math.floor(ago / size)]!.value += amount
    }
    if (metric === 'admissions') rows.forEach((r) => add(r.student.admissionDate, 1))
    else payments.forEach((p) => add(p.date, metric === 'collected' ? p.amount : 1))
    return points
  }, [metric, range, rows, payments])

  const total = series.reduce((s, p) => s + p.value, 0)
  const fmt = (v: number) => (metric === 'collected' ? money(v) : String(v))

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-semibold text-night-900">Analysis</h3>
          <p className="mt-0.5 text-xs text-faint">{METRICS[metric].label}: {fmt(total)} in the {RANGES.find((r) => r.days === range)!.label.toLowerCase()}</p>
        </div>
        <div className="flex gap-2">
          <Select value={range} onChange={(e) => setRange(Number(e.target.value))} className="h-10 w-40 bg-white" aria-label="Time range">
            {RANGES.map((r) => <option key={r.days} value={r.days}>{r.label}</option>)}
          </Select>
          <Select value={metric} onChange={(e) => setMetric(e.target.value as MetricId)} className="h-10 w-48 bg-white" aria-label="Metric">
            {(Object.keys(METRICS) as MetricId[]).map((m) => <option key={m} value={m}>{METRICS[m].label}</option>)}
          </Select>
        </div>
      </div>

      <AreaPlot series={series} fmt={fmt} unit={metric === 'collected' ? '' : METRICS[metric].unit} id="analysis" className="mt-5" />
    </Card>
  )
}

function Kpi({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <Card className="p-5">
      <p className="text-[13px] font-medium text-muted">{label}</p>
      <p className="mt-2 text-[28px] font-semibold leading-none tracking-tight text-night-900 tabular-nums">{value}</p>
      {hint && <p className="mt-1.5 text-xs text-faint">{hint}</p>}
    </Card>
  )
}

export default function StudentInsights({ rows, payments, showColleges }: { rows: Row[]; payments: Payment[]; showColleges: boolean }) {
  const d = useMemo(() => {
    const count = <T,>(key: (r: Row) => T | undefined) => {
      const m = new Map<T, number>()
      rows.forEach((r) => { const k = key(r); if (k !== undefined) m.set(k, (m.get(k) ?? 0) + 1) })
      return [...m.entries()]
    }
    const byStatus = STATUS.map((s) => ({ ...s, value: rows.filter((r) => r.status === s.id).length }))
    const fee = rows.reduce((s, r) => s + r.fee, 0)
    const paid = rows.reduce((s, r) => s + r.paid, 0)
    const colleges = count((r) => r.college?.short).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
    const collegeNames = new Map(rows.map((r) => [r.college?.short, r.college?.name]))
    const courses = count((r) => r.course?.name).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)

    // admissions per calendar month, last 6 months (zeros kept so gaps are visible)
    const now = new Date()
    const months = Array.from({ length: 6 }, (_, i) => {
      const dt = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1)
      return { key: `${dt.getFullYear()}-${dt.getMonth()}`, label: dt.toLocaleString('en-IN', { month: 'short' }), value: 0 }
    })
    rows.forEach((r) => {
      const dt = new Date(r.student.admissionDate)
      const m = months.find((x) => x.key === `${dt.getFullYear()}-${dt.getMonth()}`)
      if (m) m.value += 1
    })

    const viaMitra = rows.filter((r) => r.student.mitraId).length
    return { byStatus, fee, paid, due: Math.max(fee - paid, 0), colleges, collegeNames, courses, months, viaMitra, direct: rows.length - viaMitra }
  }, [rows])

  if (!rows.length) return null
  const done = d.byStatus.find((s) => s.id === 'paid')!.value

  return (
    <section className="mb-8 space-y-4" aria-label="Student overview">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Total students" value={rows.length} hint={showColleges ? `${d.colleges.length} colleges` : `${d.courses.length} courses`} />
        <Kpi label="Fee collected" value={compact(d.paid)} hint={`${pct(d.paid, d.fee)}% of ${compact(d.fee)}`} />
        <Kpi label="Fee pending" value={compact(d.due)} hint={`${rows.length - done} students with dues`} />
        <Kpi label="Through College Mitra" value={d.viaMitra} hint={`${pct(d.viaMitra, rows.length)}% · ${d.direct} direct`} />
      </div>

      <Analysis rows={rows} payments={payments} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Fee status" sub="Students by payment state">
          <Donut parts={d.byStatus.map((s) => ({ label: s.label, value: s.value, color: s.color }))} caption="Students" />
        </Panel>
        <Panel title="Fee collection" sub="Received vs still to collect">
          <Donut
            parts={[{ label: 'Collected', value: d.paid, color: '#0d4a33' }, { label: 'Pending', value: d.due, color: '#8f2d3a' }]}
            caption="Total fee" percentOnly
          />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {showColleges ? (
          <Panel title="Students per college" sub="Where your students study">
            <BarList items={d.colleges.map((c) => ({ ...c, note: d.collegeNames.get(c.label) }))} />
          </Panel>
        ) : (
          <Panel title="Students per course" sub="Enrolment by programme"><BarList items={d.courses.slice(0, 8)} /></Panel>
        )}

        <Panel title="New admissions" sub="Students admitted per month, last 6 months">
          <AreaPlot series={d.months} fmt={(v) => String(v)} unit="admissions" id="months" className="-mx-1" />
        </Panel>
      </div>

      {showColleges && (
        <Panel title="Students per course" sub="Top programmes by enrolment"><BarList items={d.courses.slice(0, 8)} /></Panel>
      )}
    </section>
  )
}
