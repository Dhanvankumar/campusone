import { ArrowLeft, ArrowRight, CheckCircle2, GraduationCap, ImagePlus, Printer, Trash2, Upload, X } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type MouseEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button, EmailInput, Field, Input, Select } from '../components/ui'
import { useScope } from '../lib/hooks'
import { useStore } from '../lib/store'
import { MOBILE_RE, cleanMobile, sessionOptions } from '../lib/utils'
import { AddCourseModal, AddInstitutionModal, AddMitraModal } from '../components/QuickAdd'

/** Small "+ Add …" link under a field, for staff to create the missing option on the spot. */
const AddLink = ({ onClick, children }: { onClick: () => void; children: string }) => (
  <button type="button" onClick={onClick} className="mt-1.5 inline-flex cursor-pointer items-center gap-1 text-[13px] font-semibold text-[#0d4a33] transition-colors hover:text-[#04160e] hover:underline">
    <span className="text-base leading-none">+</span>{children}
  </button>
)

type ApplicationForm = {
  profilePicture: string
  applicantName: string
  guardianName: string
  dateOfBirth: string
  phone: string
  email: string
  institution: string
  course: string
  mitraId: string
  address: string
  motherName: string
  gender: '' | 'Male' | 'Female' | 'Other'
  bloodGroup: string
  category: string
  nationality: string
  aadhaar: string
  guardianPhone: string
  session: string
  prevQualification: string
  prevBoard: string
  prevYear: string
  prevPercent: string
}

const EMPTY_FORM: ApplicationForm = {
  profilePicture: '',
  applicantName: '',
  guardianName: '',
  dateOfBirth: '',
  phone: '',
  email: '',
  institution: '',
  course: '',
  mitraId: '',
  address: '',
  motherName: '',
  gender: '',
  bloodGroup: '',
  category: '',
  nationality: 'Indian',
  aadhaar: '',
  guardianPhone: '',
  session: sessionOptions()[0]!,
  prevQualification: '',
  prevBoard: '',
  prevYear: '',
  prevPercent: '',
}

export default function Admission({ embedded = false }: { embedded?: boolean }) {
  const submitAdmission = useStore((state) => state.submitAdmission)
  const admitApplication = useStore((state) => state.admitApplication)
  const setActiveCollege = useStore((state) => state.setActiveCollege)
  const allColleges = useStore((state) => state.colleges)
  const nav = useNavigate()
  const { user, canAddStudent } = useScope()
  // Staff opening this form inside the dashboard add the student straight away (no separate approval step)
  const staffAdd = embedded && canAddStudent
  // a college admin can only admit into their own college
  const colleges = staffAdd && user?.collegeId ? allColleges.filter((c) => c.id === user.collegeId) : allColleges
  const allCourses = useStore((state) => state.courses)
  const mitras = useStore((state) => state.mitras)
  const [form, setForm] = useState(EMPTY_FORM)
  const [quick, setQuick] = useState<null | 'institution' | 'course' | 'mitra'>(null)
  const [reference, setReference] = useState('')
  const [error, setError] = useState('')
  // photo problems pop up beside the picture for 8 seconds
  const [photoError, setPhotoError] = useState('')
  const photoTimer = useRef<number>(0)
  const showPhotoError = (msg: string) => {
    setPhotoError(msg)
    window.clearTimeout(photoTimer.current)
    photoTimer.current = window.setTimeout(() => setPhotoError(''), 8000)
  }
  useEffect(() => () => window.clearTimeout(photoTimer.current), [])
  const profileInput = useRef<HTMLInputElement>(null)
  const selectedCollege = colleges.find((college) => college.name === form.institution)
  const courses = selectedCollege ? allCourses.filter((course) => course.collegeId === selectedCollege.id) : []
  const collegeMitras = selectedCollege ? mitras.filter((m) => m.collegeIds.includes(selectedCollege.id)) : []
  const canSubmit = Boolean(
    form.profilePicture &&
    form.applicantName.trim() &&
    form.guardianName.trim() &&
    form.motherName.trim() &&
    form.gender &&
    form.session &&
    (!form.aadhaar || /^\d{12}$/.test(form.aadhaar)) &&
    (!form.guardianPhone || MOBILE_RE.test(form.guardianPhone)) &&
    form.dateOfBirth &&
    MOBILE_RE.test(form.phone) &&
    form.institution &&
    form.course &&
    form.address.trim(),
  )

  // staff go back to where they came from; the public form returns to the home page
  const cancel = () => {
    const dirty = JSON.stringify(form) !== JSON.stringify(EMPTY_FORM)
    if (dirty && !reference && !window.confirm('Discard the details you entered?')) return
    if (embedded) nav(-1)
    else nav('/')
  }
  // clicking the empty area beside the form cancels too (same as the Cancel button)
  const onSideClick = (e: MouseEvent<HTMLDivElement>) => { if (e.target === e.currentTarget && !reference) cancel() }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (!form.profilePicture) { showPhotoError('Please upload your profile picture.'); return }
    try {
      const id = submitAdmission({
        ...form,
        mitraId: form.mitraId || undefined,
        applicantName: form.applicantName.trim(),
        guardianName: form.guardianName.trim(),
        motherName: form.motherName.trim(),
        gender: form.gender || undefined,
        bloodGroup: form.bloodGroup || undefined,
        category: form.category || undefined,
        nationality: form.nationality.trim() || undefined,
        aadhaar: form.aadhaar || undefined,
        guardianPhone: form.guardianPhone || undefined,
        prevQualification: form.prevQualification.trim() || undefined,
        prevBoard: form.prevBoard.trim() || undefined,
        prevYear: form.prevYear || undefined,
        prevPercent: form.prevPercent.trim() || undefined,
        address: form.address.trim(),
      })
      const savedStore = localStorage.getItem('campusone-v1')
      if (!savedStore || !savedStore.includes(`"id":"${id}"`)) {
        throw new Error('Application was not written to browser storage.')
      }
      if (staffAdd) {
        const studentId = admitApplication(id)
        if (studentId) { setActiveCollege('all'); nav(`/students/${studentId}`); return }
      }
      setReference(id)
    } catch {
      setError('Could not save this application in your browser. Check browser storage and try again.')
    }
  }

  const chooseProfilePicture = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showPhotoError('Choose a JPG, PNG, or WebP profile picture.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      showPhotoError('Choose a profile picture smaller than 2 MB.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        showPhotoError('Could not read that image. Please try another file.')
        return
      }
      setForm((current) => ({ ...current, profilePicture: reader.result as string }))
      setError('')
    }
    reader.onerror = () => showPhotoError('Could not read that image. Please try another file.')
    reader.readAsDataURL(file)
  }


  return (
    <div onClick={onSideClick} className={embedded ? 'gform text-[#1f2a24]' : 'gform min-h-dvh bg-[#e8efeb] px-4 py-6 text-[#1f2a24] sm:px-8 sm:py-8'}>
      <div className="mx-auto w-full max-w-3xl">
        {!embedded && <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-[#0d4a33] text-white"><GraduationCap className="size-5" /></span>
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#0d4a33]">Admissions</p>
              <p className="text-[14px] font-medium text-[#1f2a24]">Pandit Ujjwal Kumar Mishra Foundation</p>
            </div>
          </div>
          <Link to="/" className="group inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[14.5px] font-medium text-[#0d4a33] transition-colors duration-200 hover:bg-white hover:text-[#04160e]">
            <ArrowLeft className="size-4 transition-transform duration-200 group-hover:-translate-x-1" /> Back to home
          </Link>
        </div>}

        <form onSubmit={submit} className="space-y-3">
        <div className="overflow-hidden rounded-xl border border-[#dadce0] bg-white">
          <div className="h-2.5 bg-[#0d4a33]" />
          <div className="relative px-6 py-6 sm:px-8">
            {!reference && (
              <Button type="button" variant="outline" size="sm" onClick={cancel} className="absolute right-5 top-5 sm:right-7 sm:top-6">
                <X className="size-4" />Cancel
              </Button>
            )}
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0d4a33]">Start your journey</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#1f2a24] sm:text-4xl">Admission application</h1>
            <p className="mt-2 text-[15px] leading-6 text-[#5f6b64]">
              Share your details and choose the institution and course you&apos;re interested in.
            </p>
            {!reference && <p className="mt-4 border-t border-[#e3e8e5] pt-4 text-sm text-[#d93025]">* Indicates required question</p>}
          </div>

        {reference ? (
          <div className="px-6 pb-8 sm:px-8" role="status">
            <span className="grid size-12 place-items-center rounded-full bg-[#e8efeb] text-[#0d4a33]">
              <CheckCircle2 className="size-7" />
            </span>
            <h2 className="mt-5 text-2xl font-semibold text-[#1f2a24]">Application saved</h2>
            <p className="mt-2 text-sm leading-6 text-[#5f6b64]">
              Your demo application is saved in this browser only. It has not been sent to the college.
            </p>
            <p className="mt-4 rounded-lg border border-[#dadce0] bg-[#f3f5f4] px-4 py-3 font-mono text-sm text-[#1f2a24]">
              Reference: {reference}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to={`/application-receipt/${reference}`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-b from-[#e3cc8c] to-[#c9a95f] px-5 text-sm font-semibold text-[#1f2a1c] shadow-[0_10px_22px_-12px_rgba(90,64,12,0.6)] transition-all duration-200 hover:-translate-y-0.5">
                <Printer className="size-4" />View &amp; print receipt
              </Link>
              <Button type="button" variant="outline" onClick={() => { setForm(EMPTY_FORM); setReference('') }}>Submit another application</Button>
              <Link to="/" className="inline-flex h-11 items-center rounded-xl border border-[#dadce0] bg-white px-5 text-sm font-semibold text-[#0d4a33] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#f3f5f4]">
                Back to home
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-8 px-6 pb-8 sm:px-8">
            <div>
              <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                {/* tap the picture box to choose a photo from the device storage */}
                <button
                  type="button" onClick={() => profileInput.current?.click()}
                  aria-label={form.profilePicture ? 'Change profile picture' : 'Choose profile picture'}
                  className="group relative size-24 shrink-0 cursor-pointer overflow-hidden rounded-xl transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d4a33]"
                >
                  {form.profilePicture ? (
                    <>
                      <img src={form.profilePicture} alt="Applicant profile preview" className="size-full rounded-xl border border-[#dadce0] object-cover" />
                      <span className="absolute inset-0 grid place-items-center bg-[#04160e]/55 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        <Upload className="size-5" />
                      </span>
                    </>
                  ) : (
                    <span className="grid size-full place-items-center rounded-xl border border-dashed border-[#b9c4bd] bg-[#f3f5f4] text-[#7a867f] transition-colors duration-200 group-hover:border-[#0d4a33] group-hover:bg-[#e8efeb] group-hover:text-[#0d4a33]">
                      <ImagePlus className="size-9" />
                    </span>
                  )}
                </button>
                <div className="min-w-0">
                  <p className="text-[15px] font-medium text-[#1f2a24]">Applicant profile picture <span className="text-[#d93025]">*</span></p>
                  <p className="mt-1 text-[13px] text-[#5f6b64]">JPG, PNG or WebP. Maximum 2 MB.</p>
                  {!form.profilePicture && <p className="mt-1 text-[13px] text-[#5f6b64]">Tap the box to choose a photo.</p>}
                  {form.profilePicture && (
                    <div className="mt-3">
                      <Button type="button" variant="outline" size="sm" onClick={() => setForm((current) => ({ ...current, profilePicture: '' }))}>
                        <Trash2 className="size-3.5" />
                        Remove photo
                      </Button>
                    </div>
                  )}
                </div>
                {photoError && (
                  <div role="alert" className="flex max-w-xs items-start gap-2.5 rounded-xl border border-[#f1b8b3] bg-[#fce8e6] px-4 py-3 text-sm text-[#b3261e] shadow-lg sm:ml-2">
                    <span className="flex-1">{photoError}</span>
                    <button type="button" aria-label="Dismiss" onClick={() => setPhotoError('')} className="cursor-pointer leading-none opacity-70 hover:opacity-100">✕</button>
                  </div>
                )}
                <input
                  ref={profileInput}                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={chooseProfilePicture}
                  aria-label="Choose applicant profile picture"
                />
              </div>
            </div>

            <div className="border-t border-[#e3e8e5] pt-8">
              <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
                <Field label="Applicant full name *">
                  <Input value={form.applicantName} onChange={(event) => setForm({ ...form, applicantName: event.target.value })} autoComplete="name" required />
                </Field>
                <Field label="Father / guardian name *">
                  <Input value={form.guardianName} onChange={(event) => setForm({ ...form, guardianName: event.target.value })} required />
                </Field>
                <Field label="Mother's name *">
                  <Input value={form.motherName} onChange={(event) => setForm({ ...form, motherName: event.target.value })} required />
                </Field>
                <Field label="Date of birth *">
                  <Input type="date" value={form.dateOfBirth} max={new Date().toISOString().slice(0, 10)} onChange={(event) => setForm({ ...form, dateOfBirth: event.target.value })} required />
                </Field>
                <Field label="Mobile number *">
                  <Input
                    type="tel"
                    value={form.phone}
                    onChange={(event) => setForm({ ...form, phone: cleanMobile(event.target.value) })}
                    inputMode="numeric"
                    pattern="[6-9][0-9]{9}" title="10-digit mobile number starting with 6, 7, 8 or 9"
                    maxLength={10}
                    placeholder="10-digit number"
                    autoComplete="tel"
                    required
                  />
                </Field>
                <Field label="Gender *">
                  <Select value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value as ApplicationForm['gender'] })} required>
                    <option value="">Choose gender</option>
                    <option>Male</option><option>Female</option><option>Other</option>
                  </Select>
                </Field>
                <Field label="Blood group (optional)">
                  <Select value={form.bloodGroup} onChange={(event) => setForm({ ...form, bloodGroup: event.target.value })}>
                    <option value="">Choose blood group</option>
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((g) => <option key={g}>{g}</option>)}
                  </Select>
                </Field>
                <Field label="Category (optional)">
                  <Select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                    <option value="">Choose category</option>
                    {['General', 'OBC', 'EBC', 'SC', 'ST', 'EWS'].map((c) => <option key={c}>{c}</option>)}
                  </Select>
                </Field>
                <Field label="Nationality">
                  <Input value={form.nationality} onChange={(event) => setForm({ ...form, nationality: event.target.value })} />
                </Field>
                <Field label="Aadhaar number (optional)">
                  <Input
                    value={form.aadhaar} inputMode="numeric" maxLength={12} placeholder="12-digit number"
                    onChange={(event) => setForm({ ...form, aadhaar: event.target.value.replace(/\D/g, '').slice(0, 12) })}
                    pattern="[0-9]{12}" title="Aadhaar is 12 digits"
                  />
                </Field>
                <Field label="Parent / secondary mobile number (optional)">
                  <Input
                    type="tel" value={form.guardianPhone} inputMode="numeric" maxLength={10} placeholder="10-digit number"
                    onChange={(event) => setForm({ ...form, guardianPhone: cleanMobile(event.target.value) })}
                    pattern="[6-9][0-9]{9}" title="10-digit mobile number starting with 6, 7, 8 or 9"
                  />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Email address (optional)">
                    <EmailInput value={form.email} onChange={(v) => setForm({ ...form, email: v })} autoComplete="email" placeholder="name@gmail.com" />
                  </Field>
                </div>
              </div>
            </div>

            <div className="border-t border-[#e3e8e5] pt-8">
              <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
                <Field label="Admission session *">
                  <Select value={form.session} onChange={(event) => setForm({ ...form, session: event.target.value })} required>
                    {sessionOptions().map((x) => <option key={x} value={x}>{x}</option>)}
                  </Select>
                </Field>
                <Field label="Institution *">
                  <Select
                    value={form.institution}
                    onChange={(event) => setForm({ ...form, institution: event.target.value, course: '', mitraId: '' })}
                    required
                  >
                    <option value="">Choose an institution</option>
                    {colleges.map((college) => (
                      <option key={college.id} value={college.name}>{college.name}</option>
                    ))}
                  </Select>
                  {user?.role === 'super_admin' && staffAdd && <AddLink onClick={() => setQuick('institution')}>Add institution</AddLink>}
                </Field>
                <Field label="Course *">
                  <Select value={form.course} onChange={(event) => setForm({ ...form, course: event.target.value })} disabled={!form.institution} required>
                    <option value="">Choose a course</option>
                    {courses.map((course) => <option key={course.id} value={course.name}>{course.name}</option>)}
                  </Select>
                  {staffAdd && form.institution && <AddLink onClick={() => setQuick('course')}>Add course</AddLink>}
                </Field>
                <div className="sm:col-span-2">
                  <Field label="College Mitra (optional)">
                    <Select value={form.mitraId} onChange={(event) => setForm({ ...form, mitraId: event.target.value })} disabled={!form.institution}>
                      <option value="">{form.institution ? 'Applying directly (no Mitra)' : 'Choose an institution first'}</option>
                      {collegeMitras.map((m) => <option key={m.id} value={m.id}>{m.name} · {m.phone}</option>)}
                    </Select>
                    {staffAdd && form.institution && <AddLink onClick={() => setQuick('mitra')}>Add College Mitra</AddLink>}
                  </Field>
                </div>
                <p className="border-t border-[#e3e8e5] pt-5 text-xs font-semibold uppercase tracking-[0.16em] text-[#0d4a33] sm:col-span-2">Previous qualification</p>
                <Field label="Last exam passed (optional)">
                  <Select value={form.prevQualification} onChange={(event) => setForm({ ...form, prevQualification: event.target.value })}>
                    <option value="">Choose</option>
                    {['10th (Matric)', '12th (Intermediate)', 'Graduation', 'Post-graduation', 'Other'].map((x) => <option key={x}>{x}</option>)}
                  </Select>
                </Field>
                <Field label="Board / university (optional)">
                  <Input value={form.prevBoard} onChange={(event) => setForm({ ...form, prevBoard: event.target.value })} placeholder="e.g. BSEB, Patliputra University" />
                </Field>
                <Field label="Passing year (optional)">
                  <Input value={form.prevYear} inputMode="numeric" maxLength={4} placeholder="e.g. 2025" onChange={(event) => setForm({ ...form, prevYear: event.target.value.replace(/\D/g, '').slice(0, 4) })} />
                </Field>
                <Field label="Percentage / grade (optional)">
                  <Input value={form.prevPercent} onChange={(event) => setForm({ ...form, prevPercent: event.target.value })} placeholder="e.g. 72.4%" />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Residential address *">
                    <textarea
                      value={form.address}
                      onChange={(event) => setForm({ ...form, address: event.target.value })}
                      className="h-[100px] w-full resize-none px-3.5 py-3 outline-none"
                      autoComplete="street-address"
                      required
                    />
                  </Field>
                </div>
              </div>
            </div>
          </div>
        )}
        </div>

        {!reference && (
          <>
            {error && <p className="rounded-xl border border-[#f1b8b3] bg-[#fce8e6] px-4 py-3 text-sm text-[#b3261e]" role="alert">{error}</p>}
            <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <Button type="submit" className="h-12 shrink-0 px-8 text-[15px]" disabled={!canSubmit}>
                {staffAdd ? 'Add student' : 'Submit application'} <ArrowRight className="size-4" />
              </Button>
              <p className="max-w-md text-[13px] leading-5 text-[#5f6b64]">
                Demo form: details are stored in this browser only and are not transmitted to the college.
              </p>
            </div>
          </>
        )}
        </form>
      </div>

      {staffAdd && (
        <>
          <AddInstitutionModal open={quick === 'institution'} onClose={() => setQuick(null)} onAdded={(name) => setForm((f) => ({ ...f, institution: name, course: '', mitraId: '' }))} />
          <AddCourseModal
            open={quick === 'course'} onClose={() => setQuick(null)} collegeId={selectedCollege?.id} collegeName={selectedCollege?.name}
            onAdded={(name) => setForm((f) => ({ ...f, course: name }))}
          />
          <AddMitraModal
            open={quick === 'mitra'} onClose={() => setQuick(null)} collegeIds={selectedCollege ? [selectedCollege.id] : []}
            onAdded={(id) => setForm((f) => ({ ...f, mitraId: id }))}
          />
        </>
      )}
    </div>
  )
}
