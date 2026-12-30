import { CalendarDays, Camera, ChevronDown, ClipboardList, FilePlus2, FileText, UserPlus, GraduationCap, HandCoins, Landmark, LayoutDashboard, LogOut, Menu, Search, ShieldCheck, Users, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useScope } from '../lib/hooks'
import { ROLE_LABEL } from '../lib/seed'
import { useStore } from '../lib/store'
import { cn } from '../lib/utils'
import { SearchPalette } from './SearchPalette'
import { Avatar, Button, Select } from './ui'

export default function Layout() {
  const { user, canSearch, canAddStudent } = useScope()
  const { colleges, activeCollege, profilePictures, setActiveCollege, setProfilePicture, logout } = useStore()
  const [drawer, setDrawer] = useState(false)
  const [openMenu, setOpenMenu] = useState<string | null>(null) // which sidebar group is expanded
  const [search, setSearch] = useState(false)
  const [profileError, setProfileError] = useState('')
  const profileInput = useRef<HTMLInputElement>(null)
  const loc = useLocation()

  useEffect(() => setDrawer(false), [loc.pathname])
  // open the sidebar group that holds the page you are on, so its sub-option (Demand bills / Admission form) is visible
  useEffect(() => {
    const p = loc.pathname
    if (p.startsWith('/admissions')) setOpenMenu('/admissions')
    else if (p.startsWith('/mitra')) setOpenMenu('/mitra')
  }, [loc.pathname])
  useEffect(() => {
    if (!canSearch) return
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch((v) => !v) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [canSearch])

  if (!user) return null
  const profilePicture = profilePictures[user.id]

  const changeProfilePicture = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setProfileError('Choose a JPG, PNG, or WebP image.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setProfileError('Choose an image smaller than 2 MB.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setProfileError('Could not read that image. Please try another file.')
        return
      }
      try {
        setProfilePicture(user.id, reader.result)
        const savedStore = localStorage.getItem('campusone-v1')
        if (!savedStore || !savedStore.includes(reader.result)) {
          setProfileError('Browser storage is full. Free some space and try again.')
          return
        }
        setProfileError('')
      } catch {
        setProfileError('Could not save your profile photo in this browser.')
      }
    }
    reader.onerror = () => setProfileError('Could not read that image. Please try another file.')
    reader.readAsDataURL(file)
  }

  const nav =
    user.role === 'student' ? [{ to: '/', label: 'My profile', icon: GraduationCap }]
    : user.role === 'mitra' ? [{ to: '/', label: 'My admissions', icon: HandCoins }]
    : [
        { to: '/', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/students', label: 'Students', icon: Users },
        { to: '/admissions', label: 'Admissions', icon: ClipboardList, children: [{ to: '/admissions/form', label: 'Admission form', icon: FilePlus2 }] },
        ...(user.role === 'super_admin' ? [{ to: '/colleges', label: 'Colleges', icon: Landmark }, { to: '/admins', label: 'Admins', icon: ShieldCheck }] : []),
        { to: '/mitra', label: 'College Mitra', icon: HandCoins, children: [{ to: '/mitra-bills', label: 'Demand bills', icon: FileText }] },
      ]

  const sidebar = (
    <div className="flex h-full flex-col p-4">
      <div className="mb-9 flex items-center gap-3 border-b border-champagne-400/25 px-2 pb-6 pt-1">
        <span className="grid size-10 place-items-center rounded-xl bg-accent-500 text-night-900 shadow-lg shadow-black/15"><GraduationCap className="size-5" /></span>
        <span className="leading-tight">
          <span className="block font-[family-name:var(--font-display)] text-[19px] font-semibold tracking-tight text-champagne-100">CampusOne</span>
          <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.18em] text-champagne-300/80">Campus management</span>
        </span>
      </div>

      <nav className="space-y-1">
        {nav.map(({ to, label, icon: Icon, ...rest }) => {
          const children = 'children' in rest ? rest.children : undefined
          const expanded = !!children && openMenu === to
          const link = (path: string, text: string, I: typeof Icon, sub = false) => (
            <NavLink
              key={path} to={path} end={path === '/' || path === '/admissions'}
              onClick={children && path === to ? () => setOpenMenu(openMenu === to ? null : to) : undefined}
              className={({ isActive }) => cn(
                'flex items-center gap-3 rounded-xl font-medium transition-all duration-300 hover:translate-x-1 hover:shadow-[0_10px_24px_-10px_rgba(0,0,0,0.7)]',
                sub ? 'ml-5 px-3 py-2.5 text-[13.5px]' : 'px-3.5 py-3 text-[14.5px]',
                isActive ? 'bg-gradient-to-r from-white/12 to-white/[0.03] text-accent-300 shadow-[inset_3px_0_0_#c4a25c]' : 'text-champagne-200 hover:bg-white/5 hover:text-champagne-100',
              )}
            >
              <I className={sub ? 'size-4' : 'size-[18px]'} />{text}
              {!sub && children && <ChevronDown className={cn('ml-auto size-4 transition-transform duration-300', expanded && 'rotate-180')} />}
            </NavLink>
          )
          return (
            <div key={to} className="space-y-1">
              {link(to, label, Icon)}
              {expanded && children?.map((c) => link(c.to, c.label, c.icon, true))}
            </div>
          )
        })}
      </nav>

      <div className="mt-auto flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
        <button
          type="button"
          onClick={() => profileInput.current?.click()}
          className="group relative shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
          aria-label={profilePicture ? 'Change profile photo' : 'Add profile photo'}
          title={profilePicture ? 'Change profile photo' : 'Add profile photo'}
        >
          <Avatar name={user.name} src={profilePicture} />
          <span className="absolute inset-0 grid place-items-center rounded-full bg-night-950/65 text-champagne-100 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
            <Camera className="size-4" />
          </span>
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-champagne-100">{user.name}</p>
          <p className="truncate text-xs text-champagne-300/80">{ROLE_LABEL[user.role]}</p>
        </div>
        <button
          type="button" onClick={logout} aria-label="Sign out" title="Sign out"
          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-white/10 text-champagne-300 transition-all duration-200 hover:border-accent-300/60 hover:bg-accent-300/10 hover:text-accent-300 active:scale-95"
        >
          <LogOut className="size-4" />
        </button>
      </div>
      {profileError && <p className="mt-2 px-2 text-xs leading-5 text-rose-300" role="alert">{profileError}</p>}
    </div>
  )

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="sticky top-0 hidden h-dvh border-r border-white/5 bg-gradient-to-b from-night-900 via-night-900 to-night-950 text-champagne-100 lg:block print:hidden">{sidebar}</aside>

      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden print:hidden" onClick={() => setDrawer(false)}>
          <div className="absolute inset-0 bg-slate-900/30" />
          <aside className="relative h-full w-[272px] bg-night-900 text-champagne-100 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="sm" className="absolute right-3 top-3 z-10 text-champagne-200 hover:bg-white/10 hover:text-champagne-100" onClick={() => setDrawer(false)} aria-label="Close menu"><X className="size-4" /></Button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line/80 bg-white/90 px-4 backdrop-blur-xl sm:px-8 print:hidden">
          <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setDrawer(true)} aria-label="Open menu"><Menu className="size-5" /></Button>

          {user.role === 'super_admin' && (
            <Select value={activeCollege} onChange={(e) => setActiveCollege(e.target.value)} className="h-10 w-32! min-w-0 shrink-0 sm:h-11 sm:w-auto! sm:min-w-[170px] sm:max-w-[320px] lg:min-w-[220px] bg-white text-[15px]!" aria-label="College">
              <option value="all">All colleges</option>
              {colleges.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          )}
          {(user.role === 'admin' || user.role === 'accountant') && (
            <span className="text-sm font-medium text-muted">{colleges.find((c) => c.id === user.collegeId)?.name}</span>
          )}

          {canSearch && (
            <button
              onClick={() => setSearch(true)}
              className="flex h-10 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-xl border border-line bg-canvas/70 px-3 text-sm text-faint transition hover:border-accent-300 hover:bg-white sm:ml-4 sm:h-11 sm:max-w-2xl sm:px-4 sm:text-[15px] xl:ml-12">
              <Search className="size-4 shrink-0" />
              <span className="min-w-0 flex-1 truncate text-left">Search students…</span>
              <kbd className="hidden rounded border border-line px-1.5 text-[11px] sm:block">Ctrl K</kbd>
            </button>
          )}

          <div className="ml-auto hidden shrink-0 items-center gap-3 lg:flex">
            <span className="hidden h-10 items-center gap-2 whitespace-nowrap rounded-xl border border-[#cfdcd4] bg-[#e8efeb] px-3.5 text-[13px] font-medium text-[#0d4a33] 2xl:inline-flex">
              <CalendarDays className="size-4 text-[#6f9582]" />{new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
            {canAddStudent && (
              <Link to="/admissions/form" className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#e3cc8c] to-[#c9a95f] px-4 text-[13px] font-semibold text-[#1f2a1c] shadow-[0_8px_18px_-12px_rgba(90,64,12,0.6)] transition-all duration-200 hover:-translate-y-0.5">
                <UserPlus className="size-4" />Add student
              </Link>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 print:p-0"><Outlet /></main>
      </div>

      <input
        ref={profileInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={changeProfilePicture}
        aria-label="Choose a profile photo"
      />
      <SearchPalette open={search} onClose={() => setSearch(false)} />
    </div>
  )
}
