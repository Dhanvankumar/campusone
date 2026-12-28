import { AlertCircle, ArrowLeft, Check, Eye, EyeOff, GraduationCap, Loader2, X } from 'lucide-react'
import { useId, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router'
import { USERS } from '../lib/seed'
import { GMAIL, SUPER_ADMIN_KEY, hashPassword, makeCredential, passwordProblem, readSuperAdmin, rulesFor } from '../lib/auth'
import { useStore } from '../lib/store'
import { cn } from '../lib/utils'

/* ---------------------------------------------------------------------------
   Demo sign-in. The Super Admin registers their own Gmail + password on first use
   (a salted PBKDF2 hash is kept in this browser). Admins are created and managed by the
   Super Admin (see the Admins page). Real sign-in (and "Sign in with Google") needs the
   backend, which is not connected yet.
--------------------------------------------------------------------------- */
type LoginRole = 'super_admin' | 'admin'
const SUPER_ADMIN_USER = USERS.find((u) => u.role === 'super_admin')!
const COLLEGE_ADMIN_USER = USERS.find((u) => u.role === 'admin')!
const ROLE_OPTIONS: { id: LoginRole; label: string; hint: string }[] = [
  { id: 'super_admin', label: 'Super Admin', hint: 'Foundation owner — all colleges' },
  { id: 'admin', label: 'Admin', hint: 'College admin — one college' },
]
const MAX_TRIES = 5
const LOCK_MS = 30_000

type Account = { email: string; salt: string; hash: string }

async function makeAccount(email: string, password: string): Promise<Account> {
  return { email: email.trim().toLowerCase(), ...(await makeCredential(password)) }
}
const STRENGTH = [
  { label: 'Too weak', bar: 'bg-[#d93025]', text: 'text-[#d93025]' },
  { label: 'Weak', bar: 'bg-[#d93025]', text: 'text-[#d93025]' },
  { label: 'Fair', bar: 'bg-[#f9ab00]', text: 'text-[#b06000]' },
  { label: 'Good', bar: 'bg-[#34a853]', text: 'text-[#188038]' },
  { label: 'Strong', bar: 'bg-[#188038]', text: 'text-[#188038]' },
]

/* ---------------------------- Google-Forms style pieces ---------------------------- */

/** One white "question" card with a label, like a Google Form question. */
function Question({ label, htmlFor, children, inline = false }: { label: string; htmlFor: string; children: ReactNode; inline?: boolean }) {
  return (
    <div className={inline ? '' : 'rounded-lg border border-[#dadce0] bg-white px-5 py-5 transition-shadow duration-300 focus-within:shadow-[0_1px_3px_rgba(60,64,67,0.3)] sm:px-6'}>
      <label htmlFor={htmlFor} className="block text-[15px] font-medium text-[#1b2a22]">
        {label} <span className="text-[#d93025]">*</span>
      </label>
      {children}
    </div>
  )
}

/** Underlined "Your answer" input. */
function Answer({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...rest}
      className={cn(
        'selectable mt-2 block h-12 w-full rounded-xl border border-white/70 bg-white/55 px-4 text-[15px] text-[#1b2a22] outline-none backdrop-blur',
        'transition-all duration-200 placeholder:text-[#6b7a72] hover:bg-white/70 focus:border-[#0d4a33] focus:bg-white/80 focus:shadow-[0_0_0_3px_rgba(13,74,51,0.18)]',
        '[&:-webkit-autofill]:[-webkit-box-shadow:0_0_0_1000px_#eef4f0_inset] [&:-webkit-autofill]:[-webkit-text-fill-color:#1b2a22]',
        className,
      )}
    />
  )
}

function PasswordAnswer({ id, value, onChange, placeholder, autoComplete }: {
  id: string; value: string; onChange: (v: string) => void; placeholder: string; autoComplete: string
}) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <Answer
        id={id} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)}
        name={autoComplete === 'current-password' ? 'password' : undefined} placeholder={placeholder} autoComplete={autoComplete} className="pr-10" required
      />
      <button
        type="button" onClick={() => setShow((v) => !v)}
        aria-label={show ? 'Hide password' : 'Show password'} title={show ? 'Hide password' : 'Show password'}
        className="absolute bottom-1 right-1.5 grid size-10 place-items-center rounded-full text-[#44524a] transition-colors duration-200 hover:bg-white/70 hover:text-[#1b2a22]"
      >
        {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
      </button>
    </div>
  )
}

function PasswordRules({ password, email }: { password: string; email: string }) {
  const rules = rulesFor(password, email)
  const passed = rules.filter((r) => r.ok).length
  const score = !password ? 0 : passed === rules.length ? (password.length >= 14 ? 4 : 3) : passed >= 5 ? 2 : passed >= 3 ? 1 : 0
  const s = STRENGTH[score]!
  return (
    <div className="mt-4 rounded-xl bg-white/60 p-4">
      <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-1.5" aria-hidden="true">
          {[1, 2, 3, 4].map((i) => (
            <span key={i} className={cn('h-1.5 flex-1 rounded-full', password && i <= score ? s.bar : 'bg-[#dadce0]')} />
          ))}
        </div>
        <span className={cn('w-16 text-right text-xs font-bold', password ? s.text : 'text-[#80868b]')}>{password ? s.label : '—'}</span>
      </div>
      <ul className="mt-3 grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
        {rules.map((r) => (
          <li key={r.label} className={cn('flex items-center gap-2 text-xs', r.ok ? 'text-[#188038]' : 'text-[#5f6368]')}>
            <span className={cn('grid size-4 shrink-0 place-items-center rounded-full', r.ok ? 'bg-[#188038] text-white' : 'bg-[#dadce0] text-[#5f6368]')}>
              {r.ok ? <Check className="size-3" strokeWidth={3} /> : <X className="size-3" strokeWidth={3} />}
            </span>
            {r.label}
          </li>
        ))}
      </ul>
    </div>
  )
}

/* Rules stay hidden and slide open only while the password field is in use */
function PasswordGuide({ password, email, children }: { password: string; email: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div
      onFocus={() => setOpen(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false) }}
    >
      {children}
      <div className={cn('grid transition-all duration-300 ease-out', open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
        <div className="overflow-hidden"><PasswordRules password={password} email={email} /></div>
      </div>
    </div>
  )
}

function Problem({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[#d93025]/40 bg-white/80 px-4 py-3 text-sm text-[#c5221f]" role="alert">
      <AlertCircle className="mt-0.5 size-[18px] shrink-0" />
      <div>{children}</div>
    </div>
  )
}

const linkBtn = 'cursor-pointer font-medium text-[#0d4a33] underline-offset-4 transition-colors duration-200 hover:text-[#04160e] hover:underline'

export default function Login() {
  const login = useStore((s) => s.login)
  const admins = useStore((s) => s.admins)
  const updateAdmin = useStore((s) => s.updateAdmin)
  const uid = useId()
  const [role, setRole] = useState<LoginRole>('super_admin')
  const [superAccount, setSuperAccount] = useState<Account | null>(readSuperAdmin)
  const [view, setView] = useState<'login' | 'forgot'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [tries, setTries] = useState(0)
  const [lockedUntil, setLockedUntil] = useState(0)

  const isSuper = role === 'super_admin'
  // Only the Super Admin signs up / resets here. Admins are created and managed by the Super Admin.
  const mode: 'setup' | 'login' | 'forgot' = !isSuper ? 'login' : !superAccount ? 'setup' : view
  const roleLabel = ROLE_OPTIONS.find((r) => r.id === role)!.label

  const goTo = (next: 'login' | 'forgot') => {
    setView(next); setError(''); setNotice(''); setPassword(''); setConfirm('')
  }

  const switchRole = (next: LoginRole) => {
    if (next === role) return
    setRole(next); setView('login'); setEmail(''); setPassword(''); setConfirm('')
    setError(''); setNotice(''); setTries(0); setLockedUntil(0)
  }

  const gmailError = (value: string) =>
    GMAIL.test(value.trim()) ? '' : 'Enter a valid Gmail address (for example, name@gmail.com).'

  const policyError = (value: string, confirmValue: string) => {
    const problem = passwordProblem(value, email)
    if (problem) return problem
    if (value !== confirmValue) return 'The two passwords do not match.'
    return ''
  }

  const save = async (next: Account, message: string) => {
    try { localStorage.setItem(SUPER_ADMIN_KEY, JSON.stringify(next)) } catch { setError('Could not save in this browser.'); return }
    setSuperAccount(next); setView('login'); setPassword(''); setConfirm(''); setError(''); setTries(0); setLockedUntil(0)
    setNotice(message)
  }

  const createAccount = async (event: FormEvent) => {
    event.preventDefault()
    const problem = gmailError(email) || policyError(password, confirm)
    if (problem) return setError(problem)
    setBusy(true)
    await save(await makeAccount(email, password), 'Super Admin account created. Please log in with your Gmail and password.')
    setBusy(false)
  }

  const submitLogin = async (event: FormEvent) => {    event.preventDefault()
    const wait = Math.ceil((lockedUntil - Date.now()) / 1000)
    if (wait > 0) return setError(`Too many attempts. Try again in ${wait} seconds.`)
    const problem = gmailError(email)
    if (problem) return setError(problem)
    const typed = email.trim().toLowerCase()
    setBusy(true)

    let ok = false
    let adminId: string | undefined
    if (isSuper) {
      ok = !!superAccount && typed === superAccount.email && (await hashPassword(password, superAccount.salt)) === superAccount.hash
    } else {
      const admin = admins.find((a) => a.email === typed)
      ok = !!admin && (await hashPassword(password, admin.salt)) === admin.hash
      if (ok && admin && !admin.active) {
        setBusy(false)
        return setError('This Admin account is disabled. Please contact the Super Admin.')
      }
      adminId = ok ? admin?.id : undefined
    }
    setBusy(false)

    if (ok) {
      setError(''); setTries(0)
      // ask the browser to offer its own "Save password?" prompt (the app never stores the password itself)
      try {
        const PC = (window as unknown as { PasswordCredential?: new (d: { id: string; password: string; name?: string }) => Credential }).PasswordCredential
        if (PC && navigator.credentials?.store) void navigator.credentials.store(new PC({ id: typed, password, name: roleLabel })).catch(() => undefined)
      } catch { /* browser without the credential API: its normal form-save prompt still applies */ }
      if (isSuper) login(SUPER_ADMIN_USER.id)
      else if (adminId) { updateAdmin(adminId, { lastLogin: new Date().toISOString() }); login(COLLEGE_ADMIN_USER.id, adminId) }
      return
    }
    const used = tries + 1
    setNotice('')
    if (used >= MAX_TRIES) {
      setTries(0); setLockedUntil(Date.now() + LOCK_MS)
      setError(isSuper ? 'Too many wrong attempts. Please wait 30 seconds, or reset your password.' : 'Too many wrong attempts. Please wait 30 seconds.')
    } else {
      setTries(used)
      setError(`Incorrect Gmail or password. ${MAX_TRIES - used} attempt${MAX_TRIES - used === 1 ? '' : 's'} left.`)
    }
  }

  const resetPassword = async (event: FormEvent) => {
    event.preventDefault()
    if (!superAccount) return
    const problem = gmailError(email)
    if (problem) return setError(problem)
    if (email.trim().toLowerCase() !== superAccount.email) return setError('That Gmail address is not registered as the Super Admin.')
    const bad = policyError(password, confirm)
    if (bad) return setError(bad)
    setBusy(true)
    await save(await makeAccount(email, password), 'Password updated. Please log in with your new password.')
    setBusy(false)
  }

  const titles = {
    login: { title: `${roleLabel} login`, text: isSuper ? 'Sign in with your Gmail address and password.' : 'Sign in with the Gmail address and password your Super Admin gave you.' },
    setup: { title: 'Create Super Admin account', text: 'First time here? Register your Gmail address and a strong password.' },
    forgot: { title: 'Reset password', text: 'Enter your registered Gmail address and choose a new password.' },
  }[mode]

  const submitLabel = { login: 'Login', setup: 'Create account', forgot: 'Update password' }[mode]
  const onSubmit = { login: submitLogin, setup: createAccount, forgot: resetPassword }[mode]
  const isNew = mode !== 'login'

  return (
    <div className="relative isolate min-h-dvh overflow-hidden bg-[#0d4a33] text-[#202124]">
      <img src="/campus-building.png" alt="" aria-hidden="true" className="absolute inset-0 -z-20 size-full object-cover object-center" />
      <div className="mx-auto grid min-h-dvh w-full max-w-6xl items-center gap-8 px-5 py-10 lg:grid-cols-[1fr_470px] lg:gap-16 lg:px-10">
        {/* left: brand + title */}
        <div className="text-white [text-shadow:0_2px_14px_rgba(0,0,0,0.55)]">
          <span className="inline-flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl border border-white/30 bg-white/5 backdrop-blur-sm">
              <GraduationCap className="size-6 text-champagne-300" strokeWidth={1.6} />
            </span>
            <span className="font-[family-name:var(--font-display)] text-[28px] font-semibold tracking-[-0.02em]">CampusOne</span>
          </span>
          <div className="my-8 flex w-full max-w-sm items-center gap-3">
            <span className="h-px flex-1 bg-gradient-to-r from-champagne-400/80 to-white/10" />
            <span className="size-1.5 rotate-45 bg-champagne-400" />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-champagne-300">Secure sign in</p>
          <h1 className="mt-3 max-w-md font-[family-name:var(--font-display)] text-[44px] font-semibold leading-[1.04] tracking-[-0.025em] sm:text-[58px]">
            {titles.title.split(' ').slice(0, -1).join(' ')}{' '}
            <span className="bg-gradient-to-r from-champagne-200 via-champagne-300 to-champagne-400 bg-clip-text text-transparent">{titles.title.split(' ').slice(-1)}</span>
          </h1>
          <p className="mt-5 max-w-sm text-base leading-7 text-white/80 sm:text-[17px] sm:leading-8">{titles.text}</p>
        </div>

        {/* right: frosted glass form */}
        <div>
          <form
            onSubmit={onSubmit}
            className="rounded-[28px] border border-white/60 bg-white/45 p-6 shadow-[0_30px_80px_-20px_rgba(4,22,14,0.55),inset_0_1px_0_rgba(255,255,255,0.7)] backdrop-blur-2xl backdrop-saturate-150 sm:p-7"
          >
            <div className="flex justify-end">
              <Link to="/" className="group inline-flex items-center gap-2 rounded-full border border-[#0d4a33]/25 bg-white/70 px-4 py-2 text-sm font-semibold text-[#0d4a33] shadow-[0_6px_16px_-8px_rgba(4,22,14,0.5)] backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-[#0d4a33] hover:bg-[#0d4a33] hover:text-white hover:shadow-[0_10px_22px_-8px_rgba(4,22,14,0.7)] active:translate-y-0">
                <ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-1" /> Back to home
              </Link>
            </div>

            {notice && mode === 'login' && (
              <div className="mt-3 rounded-xl bg-white/80 px-4 py-3 text-sm text-[#146c2e]" role="status">{notice}</div>
            )}

            <div className="mt-3 space-y-5">
              <div role="radiogroup" aria-label="Login as">
                <p className="text-[15px] font-medium text-[#1b2a22]">Login as <span className="text-[#d93025]">*</span></p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {ROLE_OPTIONS.map((r) => {
                    const on = r.id === role
                    return (
                      <button
                        key={r.id} type="button" role="radio" aria-checked={on} onClick={() => switchRole(r.id)}
                        className={cn(
                          'flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md',
                          on ? 'border-[#0d4a33] bg-white/70' : 'border-white/70 bg-white/40 hover:bg-white/60',
                        )}
                      >
                        <span className={cn('grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors duration-200', on ? 'border-[#0d4a33]' : 'border-[#5f6368]')}>
                          <span className={cn('size-2.5 rounded-full bg-[#0d4a33] transition-transform duration-200', on ? 'scale-100' : 'scale-0')} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[14.5px] font-medium text-[#1b2a22]">{r.label}</span>
                          <span className="block text-[10.5px] leading-tight text-[#44524a]">{r.hint}</span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <Question inline label="Gmail address" htmlFor={`${uid}-email`}>
                <Answer
                  id={`${uid}-email`} type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }}
                  name="username" placeholder="name@gmail.com" autoComplete="username" autoFocus required
                />
              </Question>

              {isNew ? (
                <>
                  <Question inline label={mode === 'forgot' ? 'New password' : 'Create password'} htmlFor={`${uid}-pw`}>
                    <PasswordGuide password={password} email={email}>
                      <PasswordAnswer id={`${uid}-pw`} value={password} onChange={(v) => { setPassword(v); setError('') }} placeholder="Create a strong password" autoComplete="new-password" />
                    </PasswordGuide>
                  </Question>
                  <Question inline label={mode === 'forgot' ? 'Confirm new password' : 'Confirm password'} htmlFor={`${uid}-pw2`}>
                    <PasswordAnswer id={`${uid}-pw2`} value={confirm} onChange={(v) => { setConfirm(v); setError('') }} placeholder="Re-enter the password" autoComplete="new-password" />
                  </Question>
                </>
              ) : (
                <Question inline label="Password" htmlFor={`${uid}-pw`}>
                  <PasswordAnswer id={`${uid}-pw`} value={password} onChange={(v) => { setPassword(v); setError('') }} placeholder="Enter your password" autoComplete="current-password" />
                </Question>
              )}
            </div>

            {error && (
              <div className="mt-5">
                <Problem>
                  <p>{error}</p>
                  {mode === 'login' && isSuper && (
                    <button type="button" onClick={() => goTo('forgot')} className="mt-1 cursor-pointer font-semibold underline underline-offset-4 hover:opacity-80">
                      Forgot your password? Reset it here
                    </button>
                  )}
                </Problem>
              </div>
            )}

            <button
              type="submit" disabled={busy}
              className="mt-6 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#e3cc8c] to-[#c9a95f] text-[15px] font-semibold text-[#1f2a1c] shadow-[0_10px_22px_-12px_rgba(90,64,12,0.6)] transition-all duration-200 hover:-translate-y-0.5 hover:from-[#ecd79b] hover:to-[#d4b36a] hover:shadow-[0_14px_28px_-10px_rgba(90,64,12,0.7)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {busy && <Loader2 className="size-4 animate-spin" />} {submitLabel}
            </button>
            <div className="mt-4 text-center">
              {mode === 'login' && isSuper && <button type="button" onClick={() => goTo('forgot')} className={cn(linkBtn, 'text-sm')}>Forgot password?</button>}
              {mode === 'login' && !isSuper && <span className="text-xs text-[#44524a]">Forgot your password? Ask your Super Admin to reset it.</span>}
              {mode === 'forgot' && <button type="button" onClick={() => goTo('login')} className={cn(linkBtn, 'text-sm')}>Back to login</button>}
            </div>
          </form>

          <p className="px-1 pt-4 text-center text-xs leading-5 text-white/80">
            Demo mode · Your account is stored securely hashed, in this browser only.
          </p>
        </div>
      </div>
    </div>
  )
}
