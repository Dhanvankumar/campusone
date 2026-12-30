import { FilePlus2, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useScope } from '../lib/hooks'
import { useStore } from '../lib/store'
import type { AdmissionApplication } from '../lib/types'
import { fmtDate } from '../lib/utils'
import { Avatar, Button, Card, Empty, Input, Modal, PageHeader, Select, Table, Td, Th } from '../components/ui'

/** Applications received through the public admission form. */
export default function Admissions() {
  const { user } = useScope()
  const { admissionApplications, colleges, mitras, admitApplication, setActiveCollege, deleteApplication, students } = useStore()
  const navigate = useNavigate()
  const [admitError, setAdmitError] = useState('')
  const [q, setQ] = useState('')
  const [college, setCollege] = useState('all')
  const [open, setOpen] = useState<AdmissionApplication | null>(null)

  // a college admin only sees applications for their own college
  const ownName = colleges.find((c) => c.id === user?.collegeId)?.name
  const visible = useMemo(
    () => {
      // an application whose student was deleted is gone too
      const live = admissionApplications.filter((a) => !a.studentId || students.some((s) => s.id === a.studentId))
      return user?.role === 'super_admin' ? live : live.filter((a) => a.institution === ownName)
    },
    [admissionApplications, students, user, ownName],
  )
  const needle = q.trim().toLowerCase()
  const shown = visible.filter((a) => (college === 'all' || a.institution === college)
    && (!needle || a.applicantName.toLowerCase().includes(needle) || a.guardianName.toLowerCase().includes(needle)
      || a.phone.includes(needle) || a.course.toLowerCase().includes(needle) || a.id.toLowerCase().includes(needle)))
  const mitraName = (id?: string) => mitras.find((m) => m.id === id)?.name
  const canAdmit = user?.role === 'super_admin' || user?.role === 'admin'

  /** Admit (once) and open the full student profile with every action available. */
  const openProfile = (a: AdmissionApplication) => {
    const id = a.studentId ?? admitApplication(a.id)
    if (!id) { setAdmitError('This college or course is no longer available, so the student could not be created.'); return }
    setOpen(null)
    setActiveCollege('all')
    navigate(`/students/${id}`)
  }
  const openRow = (a: AdmissionApplication) => {
    setAdmitError('')
    if (a.studentId) navigate(`/students/${a.studentId}`)
    else setOpen(a)
  }

  return (
    <>
      <PageHeader
        title="Admissions" sub="Applications received through the admission form."
        action={
          <div className="flex flex-wrap items-center gap-3">
            {user?.role === 'super_admin' && (
              <Select value={college} onChange={(e) => setCollege(e.target.value)} className="w-56" aria-label="Filter by institution">
                <option value="all">All colleges</option>
                {colleges.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </Select>
            )}
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Search name, phone, course…" className="w-64 pl-9" />
            </label>
            <Link to="/admissions/form"><Button><FilePlus2 className="size-4" />Admission form</Button></Link>
          </div>
        }
      />

      <Card>
        {shown.length === 0 ? (
          <Empty>{needle || college !== 'all' ? 'No application matches your search.' : 'No applications yet. They appear here once someone submits the admission form.'}</Empty>
        ) : (
          <Table>
            <thead><tr><Th>Applicant</Th><Th>Institution</Th><Th>Course</Th><Th>College Mitra</Th><Th>Applied on</Th></tr></thead>
            <tbody>
              {shown.map((a) => (
                <tr key={a.id} onClick={() => openRow(a)} className="cursor-pointer hover:bg-canvas/60">
                  <Td>
                    <span className="flex items-center gap-3">
                      <Avatar name={a.applicantName} src={a.profilePicture} size={36} />
                      <span><span className="block font-medium">{a.applicantName}{a.studentId && <span className="ml-2 rounded-full bg-[#dfe9e3] px-2 py-0.5 text-[10px] font-semibold text-[#0d4a33]">Admitted</span>}</span><span className="block text-xs text-muted">{a.phone}</span></span>
                    </span>
                  </Td>
                  <Td className="text-muted">{a.institution}</Td>
                  <Td className="text-muted">{a.course}</Td>
                  <Td className="text-muted">{mitraName(a.mitraId) ?? 'Direct'}</Td>
                  <Td className="text-muted">{fmtDate(a.submittedAt)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Modal open={!!open} onClose={() => setOpen(null)} title="Application details">
        {open && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <Avatar name={open.applicantName} src={open.profilePicture} size={72} />
              <div>
                <p className="text-lg font-semibold">{open.applicantName}</p>
                <p className="font-mono text-xs text-muted">{open.id}</p>
              </div>
            </div>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {([
                ['Father / guardian', open.guardianName], ['Mother', open.motherName || '—'],
                ['Date of birth', fmtDate(open.dateOfBirth)], ['Gender', open.gender || '—'],
                ['Blood group', open.bloodGroup || '—'], ['Category', open.category || '—'],
                ['Nationality', open.nationality || '—'], ['Aadhaar', open.aadhaar || '—'],
                ['Mobile', open.phone], ['Parent / secondary mobile', open.guardianPhone || '—'],
                ['Email', open.email || '—'], ['Session', open.session || '—'],
                ['Institution', open.institution], ['Course', open.course],
                ['Last exam', [open.prevQualification, open.prevBoard].filter(Boolean).join(' · ') || '—'],
                ['Passing year / marks', [open.prevYear, open.prevPercent].filter(Boolean).join(' · ') || '—'],
                ['College Mitra', mitraName(open.mitraId) ?? 'Direct'], ['Applied on', fmtDate(open.submittedAt)],
              ] as const).map(([k, v]) => (
                <div key={k}><dt className="text-xs text-faint">{k}</dt><dd className="mt-0.5 text-sm font-medium">{v}</dd></div>
              ))}
              <div className="sm:col-span-2"><dt className="text-xs text-faint">Address</dt><dd className="mt-0.5 text-sm font-medium">{open.address}</dd></div>
            </dl>
            {admitError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{admitError}</p>}
            {canAdmit && (
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
                <Button variant="outline" className="mr-auto text-red-700 hover:bg-red-50" onClick={() => {
                  const linked = open.studentId && students.some((s) => s.id === open.studentId)
                  const msg = linked ? 'Delete this application? The student record stays; delete it from the Students page if needed.' : 'Delete this application?'
                  if (window.confirm(msg)) { deleteApplication(open.id); setOpen(null) }
                }}>Delete application</Button>
                <Link to={`/application-receipt/${open.id}`}><Button variant="outline">Receipt</Button></Link>
                <Button onClick={() => openProfile(open)}>Admit &amp; open student profile</Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  )
}
