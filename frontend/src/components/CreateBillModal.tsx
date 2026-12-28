import { FileText, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useScope } from '../lib/hooks'
import { useStore } from '../lib/store'
import type { Course, Mitra } from '../lib/types'
import { cn, commissionFor, feeHeadsOf, money, paidOf, studentSession } from '../lib/utils'
import { Button, Field, Input, Modal, Select } from './ui'

/**
 * Create a commission bill by choosing the students to include.
 * A bill is only created once at least one student is added to it.
 */
export default function CreateBillModal({ open, onClose, mitras, mitraId }: {
  open: boolean; onClose: () => void; mitras: Mitra[]; mitraId?: string
}) {
  const nav = useNavigate()
  const { user } = useScope()
  const { students, payments, courses, colleges, generateBill, activeCollege } = useStore()
  const [chosenMitra, setChosenMitra] = useState(mitraId ?? '')
  const [picked, setPicked] = useState<string[]>([])
  const [q, setQ] = useState('')
  const [error, setError] = useState('')
  // fee heads ticked per course (course id → head ids); a course not touched yet uses its core heads
  const [headSel, setHeadSel] = useState<Record<string, string[]>>({})
  const selectedHeads = (c: Course) => headSel[c.id] ?? feeHeadsOf(c).filter((h) => h.core).map((h) => h.id)
  const headsTotal = (c: Course) => feeHeadsOf(c).filter((h) => selectedHeads(c).includes(h.id)).reduce((s, h) => s + h.amount, 0)
  const toggleHead = (c: Course, id: string) => {
    const cur = selectedHeads(c)
    setHeadSel((p) => ({ ...p, [c.id]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] }))
  }

  const [courseTab, setCourseTab] = useState('')
  const mitra = mitras.find((m) => m.id === (mitraId ?? chosenMitra))

  // a college admin only bills admissions of their own college; super admin follows the college filter
  const scope = user?.role === 'super_admin' ? (activeCollege === 'all' ? undefined : activeCollege) : user?.collegeId
  const list = useMemo(() => {
    if (!mitra) return []
    const needle = q.trim().toLowerCase()
    return students
      .filter((s) => s.mitraId === mitra.id && (!scope || s.collegeId === scope))
      .map((s) => ({ s, paid: paidOf(s.id, payments) }))
      .filter(({ s }) => {
        if (!needle) return true
        const k = courses.find((c) => c.id === s.courseId)?.name ?? ''
        const col = colleges.find((c) => c.id === s.collegeId)
        return needle.split(/\s+/).every((w) => `${s.name} ${s.roll} ${s.fatherName} ${k} ${col?.name ?? ''} ${col?.short ?? ''} ${studentSession(s)}`.toLowerCase().includes(w))
      })
      .map((x) => {
        const c = courses.find((k) => k.id === x.s.courseId)
        // commission is worked out on what was paid, limited to the fee heads ticked for the course
        const basis = c ? Math.min(x.paid, headsTotal(c)) : x.paid
        return {
          ...x,
          basis,
          billed: !!x.s.billId,
          ready: !x.s.billId && basis > 0,
          amount: commissionFor(mitra, basis),
          course: c?.name ?? '',
          college: colleges.find((k) => k.id === x.s.collegeId)?.short ?? '',
        }
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mitra, students, payments, courses, colleges, scope, q, headSel])

  // courses of the students that can still be billed → one fee-head block each
  const billableCourses = useMemo(() => {
    const ids = new Set(students.filter((s) => mitra && s.mitraId === mitra.id && !s.billId && (!scope || s.collegeId === scope) && paidOf(s.id, payments) > 0).map((s) => s.courseId))
    return courses.filter((c) => ids.has(c.id))
  }, [students, payments, courses, mitra, scope])

  const activeCourse = billableCourses.find((c) => c.id === courseTab) ?? billableCourses[0]
  const ready = list.filter((x) => x.ready)
  const selected = ready.filter((x) => picked.includes(x.s.id))
  const total = selected.reduce((s, x) => s + x.amount, 0)
  const allOn = ready.length > 0 && selected.length === ready.length

  const toggle = (id: string) => { setError(''); setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])) }
  const reset = () => { setPicked([]); setQ(''); setError(''); setHeadSel({}); if (!mitraId) setChosenMitra('') }
  const close = () => { reset(); onClose() }

  const create = () => {
    if (!mitra || selected.length === 0) return setError('Add at least one student to create the bill.')
    const id = generateBill(mitra.id, selected.map((x) => x.s.id), Object.fromEntries(selected.map((x) => [x.s.id, x.basis])))
    if (!id) return setError('These students can no longer be billed.')
    reset(); onClose(); nav(`/bill/${id}`)
  }

  return (
    <Modal open={open} onClose={close} title="Create demand bill" xl>
      <div className="space-y-5">
        {!mitraId && (
          <Field label="College Mitra">
            <Select value={chosenMitra} onChange={(e) => { setChosenMitra(e.target.value); setPicked([]); setError('') }}>
              <option value="">Choose a Mitra…</option>
              {mitras.map((m) => <option key={m.id} value={m.id}>{m.name} · {m.phone}</option>)}
            </Select>
          </Field>
        )}

        {!mitra ? (
          <p className="rounded-xl bg-canvas/70 px-4 py-6 text-center text-sm text-muted">Choose a College Mitra to see the students you can add to the bill.</p>
        ) : (
          <>
            {/* fee-head banner: pick a course, tick what the commission is worked out on */}
            <section className="rounded-2xl border border-[#cfdcd4] bg-gradient-to-br from-[#e8efeb] to-[#dfe9e3] p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
                <div>
                  <p className="font-display text-lg font-semibold text-[#0d4a33]">Fee heads</p>
                  <p className="text-sm text-[#4d6b5c]">Tick what the commission is worked out on. It never exceeds the fee actually paid.</p>
                </div>
              </div>
              {billableCourses.length === 0 || !activeCourse ? (
                <p className="mt-4 text-sm text-muted">Fee heads appear here once a student of this Mitra has paid.</p>
              ) : (
                <>
                  <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Course">
                    {billableCourses.map((c) => {
                      const on = c.id === activeCourse.id
                      return (
                        <button
                          key={c.id} type="button" role="tab" aria-selected={on} onClick={() => setCourseTab(c.id)}
                          className={cn('cursor-pointer rounded-xl border px-4 py-2 text-left transition-all duration-200',
                            on ? 'border-[#0d4a33] bg-[#0d4a33] text-white shadow-md' : 'border-[#aebdb4] bg-white/80 text-night-900 hover:border-[#0d4a33]')}
                        >
                          <span className="block text-sm font-semibold">{c.name}</span>
                          <span className={cn('block text-xs tabular-nums', on ? 'text-white/75' : 'text-muted')}>{money(headsTotal(c))} selected</span>
                        </button>
                      )
                    })}
                  </div>

                  {([['Course fee', true], ['Certificates & extras', false]] as const).map(([label, core]) => (
                    <div key={label} className="mt-5">
                      <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#4d6b5c]">{label}</p>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {feeHeadsOf(activeCourse).filter((h) => h.core === core).map((h) => {
                          const on = selectedHeads(activeCourse).includes(h.id)
                          return (
                            <label
                              key={h.id}
                              className={cn('flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3.5 transition-all duration-200',
                                on ? 'border-[#0d4a33] bg-white shadow-sm ring-1 ring-[#0d4a33]' : 'border-[#aebdb4] bg-white/70 hover:border-[#0d4a33]')}
                            >
                              <input type="checkbox" className="size-[18px] accent-[#0d4a33]" checked={on} onChange={() => toggleHead(activeCourse, h.id)} />
                              <span className="min-w-0 flex-1 text-[15px] font-medium text-night-900">{h.name}</span>
                              <span className="text-[15px] font-semibold tabular-nums text-night-900">{money(h.amount)}</span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </section>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="relative block min-w-52 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search student, roll, college, course or session…" className="pl-9" />
              </label>
              <label className={cn('inline-flex items-center gap-2 text-sm', ready.length ? 'cursor-pointer' : 'opacity-50')}>
                <input
                  type="checkbox" className="size-4 accent-[#0d4a33]" disabled={!ready.length} checked={allOn}
                  onChange={() => setPicked(allOn ? [] : ready.map((x) => x.s.id))}
                />
                Add all ({ready.length})
              </label>
            </div>

            <div className="max-h-[40dvh] divide-y divide-line overflow-auto rounded-xl border border-[#aebdb4]">
              {list.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-muted">{q ? 'No student matches your search.' : 'No admissions through this Mitra yet.'}</p>
              ) : list.map(({ s, paid, basis, billed, ready: ok, amount, course, college }) => {
                const on = picked.includes(s.id)
                return (
                  <label
                    key={s.id}
                    className={cn('flex items-center gap-3 px-4 py-3 transition-colors duration-150', ok ? 'cursor-pointer hover:bg-canvas/60' : 'cursor-not-allowed opacity-60', on && 'bg-brand-50/60')}
                  >
                    <input type="checkbox" className="size-4 accent-[#0d4a33]" disabled={!ok} checked={on} onChange={() => toggle(s.id)} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{s.name}</span>
                      <span className="block truncate font-mono text-xs text-muted">{s.roll} · {course} · {college} · {studentSession(s)}</span>
                    </span>
                    <span className="text-right text-sm">
                      {billed ? <span className="text-xs text-muted">Already billed</span>
                        : paid > 0 && basis > 0 ? <><span className="block font-semibold tabular-nums">{money(amount)}</span><span className="block text-[11px] text-muted">on {money(basis)}</span></>
                        : paid > 0 ? <span className="text-xs text-muted">No fee head ticked</span>
                        : (
                          <>
                            <span className="block text-xs text-muted">Awaiting fee</span>
                            <Link to={`/students/${s.id}`} onClick={close} className="block text-[11px] font-semibold text-[#0d4a33] underline-offset-2 hover:underline">Collect fee first →</Link>
                          </>
                        )}
                    </span>
                  </label>
                )
              })}
            </div>

            {error && <p className="text-sm text-rose-700" role="alert">{error}</p>}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <p className="text-sm text-muted">
                <span className="font-semibold text-ink">{selected.length}</span> student{selected.length === 1 ? '' : 's'} added · Total <span className="font-semibold text-ink tabular-nums">{money(total)}</span>
              </p>
              <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={close}>Cancel</Button>
                <Button type="button" disabled={selected.length === 0} onClick={create}><FileText className="size-4" />Create bill</Button>
              </div>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
