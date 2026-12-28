import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { AFFILIATIONS, affiliationName } from '../lib/affiliations'
import { useStore } from '../lib/store'
import { Badge, Button, Card, Empty, Field, Input, Modal, PageHeader, Select, Table, Td, Th } from '../components/ui'

const BLANK = { name: '', short: '', affiliation: AFFILIATIONS[0]!.id, place: '', courses: '' }

/** One course per line, "Name, fee, years" — e.g. "BA LLB, 35000, 5". Fee and years are optional (fee defaults to 0, years to 1). */
function parseCourses(text: string): { courses: { name: string; fee: number; years?: number }[]; error: string } {
  const courses: { name: string; fee: number; years?: number }[] = []
  for (const [i, raw] of text.split('\n').entries()) {
    const line = raw.trim()
    if (!line) continue
    const parts = line.split(',').map((x) => x.trim())
    const nums: number[] = []
    while (parts.length > 1 && nums.length < 2 && /^[₹\s]*\d+$/.test(parts[parts.length - 1]!)) nums.unshift(Number(parts.pop()!.replace(/[₹\s]/g, '')))
    const name = parts.join(', ')
    const fee = nums.length === 0 ? 0 : nums[0]!
    const years = nums.length === 2 ? nums[1] : undefined
    if (years !== undefined && (years < 1 || years > 8)) return { courses, error: `Course line ${i + 1}: years must be between 1 and 8.` }
    if (!name || name.length > 80) return { courses, error: `Course line ${i + 1}: enter a course name.` }
    if (!Number.isInteger(fee) || fee < 0 || fee > 10_000_000) return { courses, error: `Course line ${i + 1}: the fee must be a whole number, like 12000.` }
    if (courses.some((c) => c.name.toLowerCase() === name.toLowerCase())) return { courses, error: `Course "${name}" is listed twice.` }
    courses.push({ name, fee, years })
  }
  return { courses, error: '' }
}

export default function Colleges() {
  const { colleges, courses, students, addCollege } = useStore()
  const [open, setOpen] = useState(false)
  const [f, setF] = useState(BLANK)
  const [error, setError] = useState('')

  const rows = useMemo(() => colleges.map((c) => ({
    c,
    courseCount: courses.filter((k) => k.collegeId === c.id).length,
    studentCount: students.filter((s) => s.collegeId === c.id).length,
  })), [colleges, courses, students])

  const close = () => { setOpen(false); setF(BLANK); setError('') }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const name = f.name.trim()
    const short = f.short.trim().toUpperCase()
    if (name.length < 2) return setError('Enter the college name.')
    if (!/^[A-Z0-9]{2,6}$/.test(short)) return setError('The short code must be 2–6 letters or digits (for example DEG).')
    if (colleges.some((c) => c.short === short)) return setError(`The code ${short} is already used by another college.`)
    if (colleges.some((c) => c.name.toLowerCase() === name.toLowerCase())) return setError('A college with this name already exists.')
    const parsed = parseCourses(f.courses)
    if (parsed.error) return setError(parsed.error)
    addCollege({ name, short, affiliation: f.affiliation, place: f.place.trim(), courses: parsed.courses })
    close()
  }

  return (
    <>
      <PageHeader
        title="Colleges" sub="Every college under the foundation, and the university or board it is affiliated with."
        action={<Button onClick={() => setOpen(true)}><Plus className="size-4" />Add college</Button>}
      />
      <Card>
        {rows.length === 0 ? <Empty>No colleges yet.</Empty> : (
          <Table>
            <thead><tr><Th>College</Th><Th>Code</Th><Th>Affiliated with</Th><Th className="text-right">Courses</Th><Th className="text-right">Students</Th></tr></thead>
            <tbody>
              {rows.map(({ c, courseCount, studentCount }) => (
                <tr key={c.id}>
                  <Td><span className="block font-medium">{c.name}</span>{c.place && <span className="block text-xs text-muted">{c.place}</span>}</Td>
                  <Td className="font-mono text-xs">{c.short}</Td>
                  <Td>{c.affiliation ? <Badge tone="slate">{affiliationName(c.affiliation) ?? c.affiliation}</Badge> : <span className="text-faint">—</span>}</Td>
                  <Td className="text-right tabular-nums">{courseCount}</Td>
                  <Td className="text-right tabular-nums">{studentCount}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Modal open={open} onClose={close} title="Add college">
        <form onSubmit={submit} className="space-y-4">
          <Field label="College name"><Input value={f.name} onChange={(e) => { setF({ ...f, name: e.target.value }); setError('') }} autoFocus required /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Short code (2–6)"><Input value={f.short} maxLength={6} placeholder="e.g. DEG" onChange={(e) => { setF({ ...f, short: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }); setError('') }} required /></Field>
            <Field label="Affiliated with">
              <Select value={f.affiliation} onChange={(e) => setF({ ...f, affiliation: e.target.value })}>
                {AFFILIATIONS.map((a) => <option key={a.id} value={a.id}>{a.short} — {a.name}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Location (optional)"><Input value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} placeholder="e.g. Hajipur, Vaishali" /></Field>
          <Field label="Courses, fees and years (optional) — one per line">
            <textarea
              value={f.courses} onChange={(e) => { setF({ ...f, courses: e.target.value }); setError('') }} rows={4}
              placeholder={'B.A., 12000, 3\nBA LLB, 35000, 5'}
              className="selectable w-full rounded-xl border border-line bg-cream-50 px-3.5 py-2.5 text-[14.5px] font-medium text-night-900 outline-none transition-colors duration-150 placeholder:text-faint hover:border-accent-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
            />
          </Field>
          {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">{error}</p>}
          <Button type="submit" className="w-full">Add college</Button>
          <p className="text-center text-[11px] leading-5 text-muted">Demo mode · saved in this browser only.</p>
        </form>
      </Modal>
    </>
  )
}
