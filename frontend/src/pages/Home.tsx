import { ArrowDown, ArrowRight, BookOpen, Check, ExternalLink, FileCheck2, GraduationCap, Landmark, Mail, MapPin, Menu, Phone, ShieldCheck, WalletCards, X } from 'lucide-react'
import { useState, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Modal } from '../components/ui'
import { AFFILIATIONS } from '../lib/affiliations'
import { useStore } from '../lib/store'

// Add the real profile links here (leave '#' until you have them)
const SOCIALS: { name: string; href: string; icon: ReactNode }[] = [
  {
    name: 'Facebook', href: '#',
    icon: <svg viewBox="0 0 24 24" fill="currentColor" className="size-5"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>,
  },
  {
    name: 'Instagram', href: '#',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5"><rect x="2" y="2" width="20" height="20" rx="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><path d="M17.5 6.5h.01" /></svg>,
  },
  {
    name: 'YouTube', href: '#',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" /><path d="m10 15 5-3-5-3z" /></svg>,
  },
  {
    name: 'X', href: '#',
    icon: <svg viewBox="0 0 24 24" fill="currentColor" className="size-[18px]"><path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" /></svg>,
  },
]
// Details taken from the foundation's official website
const OFFICIAL_SITE = 'https://ptujjwalkumarmishra.in/'
const MAP_QUERY = encodeURIComponent('Buddha World School, Vaishali, Bihar')
const MAP_EMBED = `https://www.google.com/maps?q=${MAP_QUERY}&output=embed`
const MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${MAP_QUERY}`

const CONTACT = {
  phone: '+91 96395 49675',
  phoneHref: 'tel:+919639549675',
  email: 'info@panditujjwalmishra.com',
  whatsappHref: 'https://wa.me/919639549675?text=Hello%2C%20I%20would%20like%20to%20know%20more%20about%20admissions.',
  address: 'Indu Devi Ranjeet Parkash College, Hajipur (Dighi), Pahetia Rd, Pahetiya, Ghoswar, Bihar 844117',
}
// Latest notices from the official site (newest first)
const NOTICES: { label: string; title: string; date: string; from: string; tone: string }[] = [
  { label: 'Admit cards', title: 'Admit cards for 2027 examinations', date: '02 Nov 2026', from: 'Intermediate College · School', tone: 'bg-teal-50 text-teal-700' },
  { label: 'Examinations', title: 'Provisional exam form 2025–2027 (Arts, Science, Commerce) and Matric 2026–2027', date: '28 Sep 2026', from: 'Intermediate College · School', tone: 'bg-brand-50 text-brand-700' },
  { label: 'Registration', title: 'Provisional registration 2026–2028 (Arts, Science, Commerce)', date: '25 Sep 2026', from: 'Intermediate College · School', tone: 'bg-accent-50 text-accent-800' },
  { label: 'Admissions', title: 'Admission counselling has started', date: '18 Jul 2026', from: 'Degree College', tone: 'bg-accent-50 text-accent-800' },
]
const NAV_BASE =
  'relative rounded-full px-3 py-3 text-[15px] xl:px-5 xl:text-[15.5px] font-semibold tracking-[0.005em] outline-none transition-all duration-500 ease-out hover:-translate-y-1 ' +
  'focus-visible:ring-2 focus-visible:ring-accent-400 '
const NAV_LINK = NAV_BASE +
  ' text-slate-700 hover:bg-night-900 hover:text-champagne-100 hover:ring-1 hover:ring-champagne-400/40 hover:shadow-[0_14px_26px_-10px_rgba(3,20,13,0.65)]'
const NAV_ACTIVE = NAV_LINK

const NAV_ITEMS: [string, string][] = [
  ['institutions', 'Courses'], ['about', 'About Us'], ['affiliation', 'Affiliation'], ['/admission', 'Admission'],
  ['faculty', 'Faculty'], ['contact', 'Contact'], ['notices', 'Notices'],
]

const jump =(id: string) => (event: MouseEvent<HTMLAnchorElement>) => {
  event.preventDefault()
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function Home() {
  const colleges = useStore((s) => s.colleges)
  const courses = useStore((s) => s.courses)
  const [openAff, setOpenAff] = useState<string | null>(null)
  const [menu, setMenu] = useState(false)
  const openAffiliation = AFFILIATIONS.find((a) => a.id === openAff)
  return (
    <div className="min-h-dvh overflow-x-clip bg-cream-100 text-night-900">
      <div className="relative overflow-hidden bg-[radial-gradient(900px_220px_at_50%_-40%,rgba(201,169,106,0.10),transparent),radial-gradient(500px_200px_at_100%_120%,rgba(176,141,76,0.10),transparent)] bg-cream-50">
        <div className="mx-auto grid max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-4 sm:gap-6 sm:px-8 sm:py-6">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-cream-50 p-1 shadow-[0_6px_20px_-6px_rgba(10,12,16,0.25)] ring-2 ring-champagne-300 ring-offset-2 ring-offset-cream-50 sm:size-[88px] sm:p-1.5">
            <img src="/foundation-logo.png" alt="Pandit Ujjwal Kumar Mishra Foundation logo" className="size-full rounded-full object-contain" />
          </span>
          <div className="min-w-0 text-center">
            <p className="font-[family-name:var(--font-display)] text-[17px] font-semibold leading-tight tracking-[-0.015em] text-night-900 sm:text-[30px] lg:text-[38px]">
              Pandit Ujjwal Kumar Mishra <span className="bg-gradient-to-r from-accent-700 to-accent-500 bg-clip-text text-transparent">Foundation</span>
            </p>
            <div className="mt-1.5 flex items-center justify-center gap-3 sm:mt-2.5">
              <span className="hidden h-px w-14 bg-gradient-to-r from-transparent to-champagne-400 sm:block" />
              <span className="hidden size-1.5 rotate-45 bg-champagne-400 sm:block" />
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted sm:text-[12.5px] sm:tracking-[0.22em]">Babasaheb Bhimrao Ambedkar Bihar University</p>
              <span className="hidden size-1.5 rotate-45 bg-champagne-400 sm:block" />
              <span className="hidden h-px w-14 bg-gradient-to-l from-transparent to-champagne-400 sm:block" />
            </div>
          </div>
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-cream-50 p-1 shadow-[0_6px_20px_-6px_rgba(10,12,16,0.25)] ring-2 ring-champagne-300 ring-offset-2 ring-offset-cream-50 sm:size-[88px] sm:p-1.5">
            <img src="/university-logo.png" alt="Babasaheb Bhimrao Ambedkar Bihar University logo" className="size-full rounded-full object-contain" />
          </span>
        </div>
        <div className="h-[3px] bg-gradient-to-r from-night-900 via-champagne-400 to-night-900" />
      </div>

      {/* h-0: the nav pill floats over the hero photo instead of leaving an empty band above it */}
      <header className="sticky top-0 z-50 h-0 px-4 pt-3 sm:px-8">
        <nav
          aria-label="Main navigation"
          className={`mx-auto hidden w-full max-w-7xl items-center gap-2 overflow-x-auto lg:flex rounded-full border border-line bg-cream-50 p-2 shadow-[0_12px_40px_-14px_rgba(10,12,16,0.28),inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-night-900/[0.04] transition-shadow duration-500 hover:shadow-[0_18px_50px_-14px_rgba(10,12,16,0.32),inset_0_1px_0_rgba(255,255,255,0.9)] [scrollbar-width:none]`}
        >
          <div className="flex min-w-max flex-1 items-center justify-center gap-1 xl:gap-2">
            <a href="#top" onClick={jump('top')} className={NAV_ACTIVE}>Home</a>
            {NAV_ITEMS.map(([target, label]) => target.startsWith('/')
              ? <Link key={target} to={target} className={NAV_LINK}>{label}</Link>
              : <a key={target} href={`#${target}`} onClick={jump(target)} className={NAV_LINK}>{label}</a>,
            )}
          </div>
          <Link
            to="/admin"
            className={`group inline-flex items-center gap-1.5 ${NAV_LINK}`}
          >
            Login <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </nav>

        {/* below 1024px the links fold into a hamburger menu */}
        <div className="relative mx-auto w-full max-w-7xl lg:hidden">
          <div className="flex items-center justify-between rounded-full border border-line bg-cream-50 p-2 pl-5 shadow-[0_12px_40px_-14px_rgba(10,12,16,0.28),inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-night-900/[0.04]">
            <a href="#top" onClick={(e) => { jump('top')(e); setMenu(false) }} className="text-sm font-semibold text-night-900">Home</a>
            <div className="flex items-center gap-2">
              <Link to="/admin" className={`group inline-flex items-center gap-1.5 ${NAV_LINK}`}>
                Login <ArrowRight className="size-4" />
              </Link>
              <button
                type="button" onClick={() => setMenu((v) => !v)} aria-expanded={menu} aria-label={menu ? 'Close menu' : 'Open menu'}
                className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-night-900 text-champagne-100 transition-colors duration-200 hover:bg-night-800"
              >
                {menu ? <X className="size-5" /> : <Menu className="size-5" />}
              </button>
            </div>
          </div>
          {menu && (
            <div className="menu-pop ml-auto mt-2 w-60 max-w-full overflow-hidden rounded-3xl border border-white/40 bg-gradient-to-br from-white/25 via-night-900/20 to-night-900/35 p-2 shadow-[0_18px_50px_-14px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-2xl backdrop-saturate-150">
              {NAV_ITEMS.map(([target, label]) => target.startsWith('/')
                ? <Link key={target} to={target} onClick={() => setMenu(false)} className="block rounded-2xl px-4 py-3 text-[15px] font-medium text-white [text-shadow:0_1px_6px_rgba(0,0,0,0.55)] transition-colors duration-75 hover:bg-white/15 hover:text-white">{label}</Link>
                : <a key={target} href={`#${target}`} onClick={(e) => { jump(target)(e); setMenu(false) }} className="block rounded-2xl px-4 py-3 text-[15px] font-medium text-white [text-shadow:0_1px_6px_rgba(0,0,0,0.55)] transition-colors duration-75 hover:bg-white/15 hover:text-white">{label}</a>,
              )}
            </div>
          )}
        </div>
      </header>

      <section id="top" className="relative isolate -mt-6 overflow-hidden bg-[#0b0c0f] text-champagne-100">
        <img src="/campus-building.png" alt="" aria-hidden="true" className="absolute inset-0 -z-20 size-full object-cover object-center" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0b0c0f]/88 via-[#0b0c0f]/58 to-[#0b0c0f]/18" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/40 via-transparent to-black/10" />
        <div className="relative z-10 mx-auto flex min-h-[560px] max-w-7xl items-center px-5 pb-24 pt-[8.5rem] sm:min-h-[820px] sm:px-8 sm:pb-28 sm:pt-[9.5rem]">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-champagne-300/40 bg-white/[0.05] px-3.5 py-2 text-[11px] font-medium text-champagne-100 sm:text-xs">
                <span className="size-2 rounded-full bg-teal-400 shadow-[0_0_12px_rgba(45,212,191,0.8)]" />
                A foundation for every next step
              </div>
              <h1 className="mt-6 max-w-2xl text-[42px] font-semibold leading-[1.04] tracking-[-0.025em] sm:text-6xl lg:text-[68px]">
                Where every student&apos;s <span className="bg-gradient-to-r from-champagne-200 via-champagne-300 to-champagne-400 bg-clip-text text-transparent">next chapter</span> begins.
              </h1>
              <p className="mt-6 max-w-xl text-[15px] leading-7 text-champagne-200 sm:text-lg sm:leading-8">
                Schools, intermediate, degree and law colleges in Hajipur, Vaishali — creating a clear path from the classroom to what comes next.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href="#institutions" onClick={jump('institutions')} className="group inline-flex h-12 items-center gap-2 rounded-xl border border-white/30 bg-white/5 px-5 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-accent-500 hover:bg-accent-500 hover:text-night-900 hover:shadow-xl sm:px-6">
                  Discover More <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
                </a>
                <Link to="/admission" className="group inline-flex h-12 items-center gap-2 rounded-xl border border-white/30 bg-white/5 px-5 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-night-900 hover:shadow-xl sm:px-6">
                  Apply <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </div>
              <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-xs font-medium text-champagne-300/80">
                <span className="inline-flex items-center gap-2"><Check className="size-4 text-teal-300" /> Learn at every stage</span>
                <span className="inline-flex items-center gap-2"><Check className="size-4 text-teal-300" /> One connected campus</span>
              </div>
            </div>

        </div>
      </section>

      <section aria-label="Quick links" className="relative z-10 mx-auto -mt-16 grid max-w-7xl gap-2 px-4 sm:-mt-32 sm:grid-cols-3 sm:gap-4 sm:px-8">
        {[
          { icon: BookOpen, title: 'Find your course', detail: 'Explore programmes and colleges', target: 'institutions', color: 'bg-brand-50 text-brand-700' },
          { icon: FileCheck2, title: 'Admission process', detail: 'Know what to expect at each step', target: 'admission', color: 'bg-teal-50 text-teal-600' },
          { icon: WalletCards, title: 'Student portal', detail: 'Fees, receipts and your profile', target: '/admin', color: 'bg-accent-50 text-accent-700' },
        ].map(({ icon: Icon, title, detail, target, color }) => (
          <a key={title} href={target.startsWith('/') ? target : `#${target}`} onClick={target.startsWith('/') ? undefined : jump(target)} className="group relative flex items-center gap-3 overflow-hidden rounded-2xl border border-white/30 bg-white/5 p-4 backdrop-blur-sm transition-all duration-300 ease-out hover:-translate-y-2 hover:scale-[1.02] hover:border-white/50 hover:bg-white/10 active:translate-y-0 active:scale-100 sm:p-5">
            <span className={`grid size-11 shrink-0 place-items-center rounded-xl transition-all duration-300 group-hover:-rotate-6 group-hover:scale-110 group-hover:bg-night-900 group-hover:text-champagne-300 group-hover:shadow-[0_10px_20px_-8px_rgba(3,20,13,0.7)] ${color}`}><Icon className="size-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold text-white">{title}</span>
              <span className="mt-1 block text-xs text-white/75">{detail}</span>
            </span>
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-transparent transition-all duration-300 group-hover:bg-night-900 group-hover:shadow-md"><ArrowRight className="size-4 text-white/70 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-accent-300" /></span>
          </a>
        ))}
      </section>

      <section id="institutions" className="scroll-mt-8">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-20">
          <div className="grid gap-8 rounded-[30px] border border-champagne-400/30 bg-night-900 p-6 text-champagne-100 shadow-[0_24px_70px_rgba(10,12,16,0.16)] sm:p-8 lg:grid-cols-[0.94fr_1.06fr] lg:items-center lg:gap-12 lg:px-12 lg:py-12">
            <div className="max-w-xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-champagne-300">Our institutions</p>
              <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                Four institutions.<br />One path from Class IX to law.
              </h2>
              <p className="mt-4 max-w-lg text-[15.5px] leading-[1.8] text-champagne-200 sm:text-[17px]">
                Choose the stage that fits you. Each campus offers a distinct route to learn, grow and move forward.
              </p>
              <Link to="/admission" className="group mt-7 inline-flex h-11 items-center gap-2 rounded-xl bg-accent-500 px-5 text-sm font-bold text-night-900 shadow-lg shadow-black/10 transition-all duration-200 hover:-translate-y-0.5 hover:bg-accent-400 hover:shadow-xl">
                Start an application <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <article className="group flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.045] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent-400/40 hover:bg-white/[0.08] hover:shadow-lg">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.09] text-accent-400 transition-colors duration-200 group-hover:bg-accent-500 group-hover:text-night-900"><GraduationCap className="size-5" /></span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-champagne-100">Degree College</h3>
                  <p className="mt-1 text-xs leading-5 text-champagne-200">B.A. · B.Sc. · B.Com. · BBA · BCA · BJMC · BMC · BLIS</p>
                </div>
              </article>
              <article className="group flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.045] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent-400/40 hover:bg-white/[0.08] hover:shadow-lg">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.09] text-accent-400 transition-colors duration-200 group-hover:bg-accent-500 group-hover:text-night-900"><Landmark className="size-5" /></span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-champagne-100">Law College</h3>
                  <p className="mt-1 text-xs leading-5 text-champagne-200">LLB · BA LLB</p>
                </div>
              </article>
              <article className="group flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.045] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent-400/40 hover:bg-white/[0.08] hover:shadow-lg">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.09] text-accent-400 transition-colors duration-200 group-hover:bg-accent-500 group-hover:text-night-900"><BookOpen className="size-5" /></span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-champagne-100">Intermediate College</h3>
                  <p className="mt-1 text-xs leading-5 text-champagne-200">Arts · Science · Commerce</p>
                </div>
              </article>
              <article className="group flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.045] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent-400/40 hover:bg-white/[0.08] hover:shadow-lg">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.09] text-accent-400 transition-colors duration-200 group-hover:bg-accent-500 group-hover:text-night-900"><GraduationCap className="size-5" /></span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-champagne-100">School</h3>
                  <p className="mt-1 text-xs leading-5 text-champagne-200">Classes IX and X</p>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      <section id="admission" className="scroll-mt-8 bg-cream-200/60">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">How admission works</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-night-900 sm:text-4xl">From application to your first day.</h2>
            <p className="mt-3 text-[15.5px] leading-[1.8] text-muted sm:text-[17px]">A simple path to help you take the next step with confidence.</p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { number: '01', title: 'Choose a course', detail: 'Explore institutions and find a programme that fits your goals.' },
              { number: '02', title: 'Apply online', detail: 'Share your details and the course you want to pursue.' },
              { number: '03', title: 'Counselling & fees', detail: 'Attend counselling and complete the fee process.' },
              { number: '04', title: 'Get your ID', detail: 'Access your student profile, receipt and college updates.' },
            ].map((step) => (
              <article key={step.number} className="group cursor-default rounded-xl border-l-[3px] border-l-night-900 py-4 pl-4 pr-3 transition-all duration-500 ease-out hover:-translate-y-1 hover:border-l-champagne-400 hover:bg-night-900 hover:shadow-[0_18px_36px_-12px_rgba(3,20,13,0.55)]">
                <p className="text-4xl font-semibold tracking-tight text-brand-600 transition-colors duration-500 group-hover:text-champagne-400">{step.number}</p>
                <h3 className="mt-3 text-base font-semibold text-night-900 transition-colors duration-500 group-hover:text-champagne-100">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted transition-colors duration-500 group-hover:text-champagne-200/80">{step.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="scroll-mt-8 bg-cream-200/60">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">About us</p>
            <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-night-900 sm:text-4xl">Rooted in Hajipur.<br />Focused on what&apos;s next.</h2>
          </div>
          <div>
            <p className="max-w-2xl text-[15.5px] leading-[1.85] text-muted sm:text-[17px]">
              Pandit Ujjwal Kumar Mishra Foundation is a dedicated educational and social development institution committed to empowering individuals through quality education, ethical values and skill-oriented learning. Located in Hajipur, Vaishali, Bihar, it strives to create an inclusive environment where students are inspired to achieve academic excellence while building the confidence, leadership and responsibility to contribute positively to society.
            </p>
            <div className="mt-7 grid gap-3 sm:grid-cols-3">
              {[
                { title: 'Quality education', detail: 'Industry-focused curriculum with experienced faculty.' },
                { title: 'Modern learning', detail: 'Smart classrooms and a practical learning environment.' },
                { title: 'Career support', detail: 'Placement assistance and skill development programmes.' },
              ].map(({ title, detail }) => (
                <div key={title} className="group cursor-default rounded-2xl border border-line bg-cream-50 p-4 shadow-sm transition-all duration-500 ease-out hover:-translate-y-1 hover:border-champagne-400/40 hover:bg-night-900 hover:shadow-[0_18px_36px_-12px_rgba(3,20,13,0.55)]">
                  <p className="text-sm font-semibold text-night-900 transition-colors duration-500 group-hover:text-champagne-100">{title}</p>
                  <p className="mt-1.5 text-xs leading-5 text-muted transition-colors duration-500 group-hover:text-champagne-200/80">{detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="affiliation" className="scroll-mt-8 border-t border-line">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">Affiliated with</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-night-900 sm:text-4xl">Our affiliations.</h2>
            <p className="mt-3 text-[15.5px] leading-[1.8] text-muted">The universities and board our institutions are affiliated with.</p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {AFFILIATIONS.map((a) => {
              const list = colleges.filter((c) => c.affiliation === a.id)
              return (
                <article key={a.id} className="flex cursor-default flex-col items-center rounded-3xl border border-line bg-cream-50 p-6 text-center shadow-[0_8px_24px_-12px_rgba(10,12,16,0.18)] transition-all duration-500 ease-out hover:-translate-y-3 hover:scale-[1.03] hover:shadow-[0_6px_12px_rgba(10,12,16,0.08),0_32px_56px_-14px_rgba(10,12,16,0.35)]">
                  <span className="grid size-24 place-items-center rounded-full bg-white p-2 ring-2 ring-champagne-300 ring-offset-4 ring-offset-cream-50">
                    {a.logo ? (
                      <img src={a.logo} alt={`${a.name} logo`} className="size-full rounded-full object-contain" />
                    ) : (
                      <span className="grid size-full place-items-center rounded-full bg-night-900 font-[family-name:var(--font-display)] text-xl font-semibold tracking-wide text-champagne-200">{a.short}</span>
                    )}
                  </span>
                  <span className="mt-5 inline-flex rounded-full bg-brand-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-700">{a.kind}</span>
                  <h3 className="mt-3 text-[17px] font-semibold leading-snug text-night-900">{a.name}</h3>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted"><MapPin className="size-3.5" /> {a.place}</p>

                  <div className="mt-5 w-full border-t border-line pt-4">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">{list.length} {list.length === 1 ? 'college' : 'colleges'}</p>
                    {list.length === 0 ? (
                      <p className="mt-2 text-xs text-faint">No colleges listed yet.</p>
                    ) : (
                      <ul className="mt-2 space-y-1.5 text-[13px] font-medium text-night-900">
                        {list.slice(0, 3).map((c) => <li key={c.id} className="truncate">{c.name}</li>)}
                      </ul>
                    )}
                    {list.length > 0 && (
                      <button
                        type="button" onClick={() => setOpenAff(a.id)}
                        className="group mt-3 inline-flex items-center gap-1.5 rounded-full bg-night-900 px-4 py-2 text-xs font-semibold text-champagne-100 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_20px_-8px_rgba(3,20,13,0.7)]"
                      >
                        {list.length > 3 ? `+${list.length - 3} more · ` : ''}View all <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <Modal open={!!openAffiliation} onClose={() => setOpenAff(null)} title={openAffiliation ? `${openAffiliation.short} · affiliated colleges` : ''}>
        {openAffiliation && (
          <>
            <p className="-mt-3 mb-4 text-sm text-muted">{openAffiliation.name}</p>
            <ul className="space-y-2.5">
              {colleges.filter((c) => c.affiliation === openAffiliation.id).map((c) => {
                const n = courses.filter((k) => k.collegeId === c.id).length
                return (
                  <li key={c.id} className="flex items-start gap-3 rounded-xl border border-line bg-white p-3.5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-night-900 text-champagne-300"><GraduationCap className="size-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-night-900">{c.name}</span>
                      <span className="mt-0.5 block text-xs text-muted">{[c.place, `${n} ${n === 1 ? 'course' : 'courses'}`].filter(Boolean).join(' · ')}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-1 font-mono text-[10px] font-bold text-brand-700">{c.short}</span>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </Modal>

      <section id="faculty" className="scroll-mt-8 bg-cream-200/60">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">Faculty</p>
          <div className="mt-3 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
            <h2 className="max-w-lg text-3xl font-semibold leading-tight tracking-tight text-night-900 sm:text-4xl">Guidance that grows with every student.</h2>
            <div>
              <p className="max-w-2xl text-[15.5px] leading-[1.85] text-muted sm:text-[17px]">
                Dedicated educators support students across school, intermediate and higher education — building strong foundations and encouraging curiosity at every stage.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {['School education', 'Arts & sciences', 'Commerce & management', 'Law programmes'].map((area) => (
                  <span key={area} className="rounded-full border border-line bg-cream-50 px-4 py-2 text-xs font-medium text-night-900 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent-300 hover:bg-accent-50 hover:text-accent-800">{area}</span>
                ))}
              </div>
              <div className="group mt-8 flex max-w-md items-center gap-4 rounded-2xl border border-line bg-cream-50 p-4 shadow-sm transition-all duration-500 ease-out hover:-translate-y-1 hover:border-champagne-400/40 hover:bg-night-900 hover:shadow-[0_18px_36px_-12px_rgba(3,20,13,0.55)]">
                <span className="grid size-14 shrink-0 place-items-center rounded-full bg-night-900 font-[family-name:var(--font-display)] text-lg font-semibold text-champagne-200 transition-colors duration-500 group-hover:bg-champagne-400 group-hover:text-night-900">PK</span>
                <div>
                  <p className="text-base font-semibold text-night-900 transition-colors duration-500 group-hover:text-champagne-100">Pandit Ujjwal Kumar Mishra</p>
                  <p className="mt-0.5 text-xs font-bold uppercase tracking-[0.14em] text-accent-700 transition-colors duration-500 group-hover:text-champagne-300">Director</p>
                  <p className="mt-1 text-xs text-muted transition-colors duration-500 group-hover:text-champagne-200/80">Qualification: Ph.D.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="notices" className="scroll-mt-8">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">Notice board</p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight text-night-900 sm:text-4xl">Updates for students &amp; families.</h2>
              <p className="mt-2 text-sm text-muted">Check with your institution for the latest dates and schedules.</p>
            </div>
            <a href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-2 text-sm font-semibold text-brand-700 transition-colors duration-200 hover:text-accent-700">
              All notices on the official site <ExternalLink className="size-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </div>
          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {NOTICES.map(({ label, title, date, from, tone }) => (
              <article key={title} className="group flex flex-col rounded-2xl border border-line bg-cream-50 p-5 shadow-sm transition-all duration-500 ease-out hover:-translate-y-3 hover:scale-[1.03] hover:shadow-[0_6px_12px_rgba(10,12,16,0.08),0_32px_56px_-14px_rgba(10,12,16,0.35)]">
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${tone}`}>{label}</span>
                  <time className="text-[11px] font-semibold text-muted">{date}</time>
                </div>
                <h3 className="mt-4 text-sm font-semibold leading-6 text-night-900">{title}</h3>
                <p className="mt-2 text-xs leading-5 text-muted">{from}</p>
                <a href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs font-semibold text-brand-700">
                  View notice <ExternalLink className="size-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-12 sm:px-8 sm:pb-16">
        <div className="mx-auto grid max-w-7xl gap-8 overflow-hidden rounded-[28px] border border-champagne-400/30 bg-night-900 p-6 text-champagne-100 sm:p-10 lg:grid-cols-[1fr_0.8fr] lg:items-center lg:p-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-champagne-300">Your next chapter starts here</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Ready to take the next step?</h2>
            <p className="mt-3 max-w-lg text-[15.5px] leading-[1.8] text-champagne-200 sm:text-[17px]">
              Explore your options, discover a course and connect with the right campus team.
            </p>
            <Link to="/admin" className="group mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-accent-500 px-5 text-sm font-bold text-night-900 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-accent-400 hover:shadow-lg">
              Get started <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
          <div className="grid gap-3">
            {[
              { icon: GraduationCap, title: 'A place to grow', detail: 'Learn at every stage of your journey.' },
              { icon: ShieldCheck, title: 'Your records, together', detail: 'Keep profiles, fees and receipts connected.' },
              { icon: ArrowDown, title: 'One simple portal', detail: 'Find the information you need, when you need it.' },
            ].map(({ icon: Icon, title, detail }) => (
              <div key={title} className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-4 transition-all duration-200 hover:translate-x-1 hover:border-accent-400/40 hover:bg-white/[0.09]">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-accent-300 transition-colors duration-200 group-hover:bg-accent-500 group-hover:text-night-900"><Icon className="size-5" /></span>
                <span>
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="mt-1 block text-xs text-champagne-200">{detail}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="location" className="scroll-mt-20 bg-cream-100 px-5 py-14 sm:px-8 sm:py-16">
        <div className="mx-auto mb-6 max-w-7xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent-700">Find us on the map</p>
          <span className="mt-3 block h-px w-10 bg-gradient-to-r from-champagne-400 to-transparent" />
        </div>
        <div className="mx-auto max-w-7xl">
          <div className="overflow-hidden rounded-3xl border border-line bg-cream-50 shadow-[0_20px_50px_-25px_rgba(10,12,16,0.3)]">
            <iframe
              title="Buddha World School on Google Maps"
              src={MAP_EMBED}
              className="block h-[300px] w-full border-0 sm:h-[400px]"
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />
            <div className="flex flex-col gap-4 border-t border-line p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-night-900 text-champagne-300"><MapPin className="size-5" /></span>
                <span>
                  <span className="block text-[15px] font-semibold text-night-900">Buddha World School</span>
                  <span className="block text-sm text-muted">Vaishali, Bihar</span>
                </span>
              </div>
              <a href={MAP_LINK} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent-500 px-5 text-sm font-bold text-night-900 transition-all duration-200 hover:-translate-y-0.5 hover:bg-accent-400">
                Open in Google Maps <ExternalLink className="size-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer id="contact" className="relative scroll-mt-8 overflow-hidden bg-night-950 text-champagne-100">
        <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-night-950 via-champagne-400 to-night-950" />
        <div className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-champagne-400/10 blur-[90px]" />
        <div className="pointer-events-none absolute -bottom-32 -right-20 size-80 rounded-full bg-champagne-500/10 blur-[100px]" />

        <div className="relative mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[1.4fr_1fr_1fr] lg:gap-16">
          <div>
            <div className="flex items-center gap-4">
              <span className="grid size-16 shrink-0 place-items-center rounded-full bg-cream-50 p-1 ring-2 ring-champagne-300 ring-offset-2 ring-offset-night-950">
                <img src="/foundation-logo.png" alt="" className="size-full rounded-full object-contain" />
              </span>
              <p className="font-[family-name:var(--font-display)] text-[22px] font-semibold leading-tight tracking-[-0.01em] text-champagne-100">
                Pandit Ujjwal Kumar Mishra <span className="text-champagne-300">Foundation</span>
              </p>
            </div>
            <p className="mt-5 max-w-md text-[15px] leading-[1.8] text-champagne-200/80">
              An educational community in Hajipur, Vaishali, Bihar, bringing schools, intermediate, degree and law education together.
            </p>

            <p className="mt-7 text-xs font-bold uppercase tracking-[0.18em] text-champagne-300">Follow us</p>
            <div className="mt-3 flex flex-wrap gap-3">
              {SOCIALS.map(({ name, href, icon }) => (
                <a
                  key={name} href={href} aria-label={name} title={name}
                  target={href === '#' ? undefined : '_blank'} rel="noopener noreferrer"
                  onClick={href === '#' ? (e) => e.preventDefault() : undefined}
                  className="group relative grid size-12 place-items-center rounded-full border border-champagne-300/30 bg-white/[0.07] text-champagne-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)] backdrop-blur transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-champagne-300 hover:bg-champagne-400 hover:text-night-950 hover:shadow-[0_6px_14px_-6px_rgba(201,169,106,0.55)]"
                >
                  {icon}
                </a>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-champagne-300">Our institutions</p>
            <span className="mt-3 block h-px w-10 bg-gradient-to-r from-champagne-400 to-transparent" />
            <ul className="mt-5 space-y-3 text-[15px] text-champagne-100/90">
              {['School', 'Intermediate College', 'Degree College', 'Law College'].map((name) => (
                <li key={name} className="flex items-center gap-3">
                  <span className="size-1.5 rotate-45 bg-champagne-400" />{name}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-champagne-300">Find us</p>
            <span className="mt-3 block h-px w-10 bg-gradient-to-r from-champagne-400 to-transparent" />
            <div className="mt-5 flex items-start gap-3 text-[15px] leading-7 text-champagne-100/90">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-champagne-300 ring-1 ring-champagne-300/30"><MapPin className="size-[18px]" /></span>
              <span>{CONTACT.address}</span>
            </div>
            <a href={CONTACT.phoneHref} className="group mt-4 flex items-center gap-3 text-[15px] leading-7 text-champagne-100/90 transition-colors duration-300 hover:text-champagne-300">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-champagne-300 ring-1 ring-champagne-300/30 transition-colors duration-300 group-hover:bg-champagne-400 group-hover:text-night-950"><Phone className="size-[18px]" /></span>
              <span>{CONTACT.phone}</span>
            </a>
            <a href={`mailto:${CONTACT.email}`} className="group mt-4 flex items-center gap-3 break-all text-[15px] leading-7 text-champagne-100/90 transition-colors duration-300 hover:text-champagne-300">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-champagne-300 ring-1 ring-champagne-300/30 transition-colors duration-300 group-hover:bg-champagne-400 group-hover:text-night-950"><Mail className="size-[18px]" /></span>
              <span>{CONTACT.email}</span>
            </a>
            <div className="mt-4 flex items-start gap-3 text-[15px] leading-7 text-champagne-100/90">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-champagne-300 ring-1 ring-champagne-300/30"><Landmark className="size-[18px]" /></span>
              <span>Babasaheb Bhimrao<br />Ambedkar Bihar University</span>
            </div>
          </div>
        </div>

        <div className="relative border-t border-champagne-400/20">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-xs text-champagne-200/70 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p>© {new Date().getFullYear()} Pandit Ujjwal Kumar Mishra Foundation. All rights reserved.</p>
            <p className="tracking-[0.12em] uppercase">Powered by CampusOne</p>
          </div>
        </div>
      </footer>

      {/* WhatsApp: logo-sized button pinned to the bottom-right corner */}
      <a
        href={CONTACT.whatsappHref} target="_blank" rel="noopener noreferrer"
        aria-label="Chat on WhatsApp" title="Chat on WhatsApp"
        className="fixed bottom-5 right-5 z-[60] grid size-14 place-items-center rounded-full bg-[#25d366] text-white shadow-[0_10px_24px_-8px_rgba(37,211,102,0.8)] ring-1 ring-white/30 transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-110 hover:shadow-[0_14px_30px_-8px_rgba(37,211,102,0.95)] active:scale-100"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-7"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" /></svg>
      </a>
    </div>
  )
}
