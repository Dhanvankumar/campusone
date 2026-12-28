import { Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useScope } from '../lib/hooks'
import { useStore } from '../lib/store'
import type { FeeStatus } from '../lib/types'
import { fmtDate, money, studentSession } from '../lib/utils'
import { matchesQuery, studentSearchText } from '../lib/search'
import StudentInsights from '../components/StudentInsights'
import { Avatar, Button, Card, Empty, Input, PageHeader, Select, StatusBadge, Table, Td, Th } from '../components/ui'

export default function Students() {
  const { rows, payments, canAddStudent, user } = useScope()
  const activeCollege = useStore((s) => s.activeCollege)

  // opened from the dashboard's Total students card: show only the list, without the charts above it
  const listOnly = useSearchParams()[0].get('view') === 'list'
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'all' | FeeStatus>('all')
  const [order, setOrder] = useState<'new' | 'old'>('new') // by admission time
  const [college, setCollege] = useState('all')
  const [course, setCourse] = useState('all')
  const [session, setSession] = useState('all')
  const [source, setSource] = useState<'all' | 'mitra' | 'direct'>('all')
  const [gender, setGender] = useState('all')

  const collegeOptions = useMemo(() => [...new Map(rows.map((r) => [r.college.id, r.college])).values()], [rows])
  const courseOptions = useMemo(
    () => [...new Map(rows.filter((r) => college === 'all' || r.college.id === college).map((r) => [r.course.id, r.course])).values()],
    [rows, college],
  )
  const sessionOptions = useMemo(() => [...new Set(rows.map((r) => studentSession(r.student)))].sort().reverse(), [rows])

  const list = useMemo(() => {
    const dir = order === 'new' ? -1 : 1
    return rows.filter((r) =>
      (status === 'all' || r.status === status) &&
      (college === 'all' || r.college.id === college) &&
      (course === 'all' || r.course.id === course) &&
      (session === 'all' || studentSession(r.student) === session) &&
      (source === 'all' || (source === 'mitra' ? !!r.student.mitraId : !r.student.mitraId)) &&
      (gender === 'all' || r.student.gender === gender) &&
      matchesQuery(studentSearchText(r), q),
    ).sort((a, b) => dir * (+new Date(a.student.admissionDate) - +new Date(b.student.admissionDate)))
  }, [rows, q, status, order, college, course, session, source, gender])

  const filtersOn = q !== '' || status !== 'all' || college !== 'all' || course !== 'all' || session !== 'all' || source !== 'all' || gender !== 'all'
  const clearFilters = () => { setQ(''); setStatus('all'); setCollege('all'); setCourse('all'); setSession('all'); setSource('all'); setGender('all') }
  const multi = user?.role === 'super_admin' && activeCollege === 'all'

  return (
    <>
      {!listOnly && <PageHeader
        title="Students" sub={`${list.length} of ${rows.length} students`}
        action={canAddStudent && <Link to="/admissions/form"><Button><Plus className="size-4" />Add student</Button></Link>}
      />}

      {!listOnly && <StudentInsights rows={rows} payments={payments} showColleges={multi} />}

      <Card>
        <div className="space-y-3 border-b border-line p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-faint" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, parents, roll, phone, email, college, course, session…" className="pl-9" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {multi && collegeOptions.length > 1 && (
              <Select value={college} onChange={(e) => { setCollege(e.target.value); setCourse('all') }} className="w-auto!" aria-label="Filter by college">
                <option value="all">All colleges</option>
                {collegeOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            )}
            <Select value={course} onChange={(e) => setCourse(e.target.value)} className="w-auto!" aria-label="Filter by course">
              <option value="all">All courses</option>
              {courseOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Select value={session} onChange={(e) => setSession(e.target.value)} className="w-auto!" aria-label="Filter by session">
              <option value="all">All sessions</option>
              {sessionOptions.map((x) => <option key={x} value={x}>Session {x}</option>)}
            </Select>
            <Select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="w-auto!" aria-label="Filter by fee status">
              <option value="all">All status</option>
              <option value="paid">Payment Done</option>
              <option value="partial">Partial</option>
              <option value="pending">Pending</option>
            </Select>
            <Select value={source} onChange={(e) => setSource(e.target.value as typeof source)} className="w-auto!" aria-label="Filter by admission source">
              <option value="all">All admissions</option>
              <option value="mitra">Through College Mitra</option>
              <option value="direct">Direct</option>
            </Select>
            <Select value={gender} onChange={(e) => setGender(e.target.value)} className="w-auto!" aria-label="Filter by gender">
              <option value="all">All genders</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </Select>
            <Select value={order} onChange={(e) => setOrder(e.target.value as typeof order)} className="w-auto!" aria-label="Sort by admission time">
              <option value="new">Newest first</option>
              <option value="old">Oldest first</option>
            </Select>
            {filtersOn && (
              <button type="button" onClick={clearFilters} className="cursor-pointer text-sm font-semibold text-[#0d4a33] underline-offset-4 hover:underline">Clear filters</button>
            )}
            <span className="ml-auto text-xs text-muted">{list.length} of {rows.length} students</span>
          </div>
        </div>
        {list.length === 0 ? <Empty>No students match.</Empty> : (
          <Table>
            <thead>
              <tr><Th>Student</Th><Th>Roll no.</Th><Th>Course</Th>{multi && <Th>College</Th>}<Th>Admitted</Th><Th>Fee status</Th><Th className="text-right">Paid</Th></tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.student.id} className="hover:bg-canvas/60">
                  <Td>
                    <Link to={`/students/${r.student.id}`} className="flex items-center gap-3">
                      <Avatar name={r.student.name} size={32} />
                      <span>
                        <span className="block font-medium">{r.student.name}</span>
                        <span className="block text-xs text-muted">S/o {r.student.fatherName}</span>
                      </span>
                    </Link>
                  </Td>
                  <Td className="font-mono text-[13px]">{r.student.roll}</Td>
                  <Td>{r.course.name}</Td>
                  {multi && <Td className="text-muted">{r.college.name}</Td>}
                  <Td className="text-muted">{fmtDate(r.student.admissionDate)}</Td>
                  <Td><StatusBadge status={r.status} /></Td>
                  <Td className="text-right tabular-nums">{money(r.paid)} <span className="text-faint">/ {money(r.fee)}</span></Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

    </>
  )
}
