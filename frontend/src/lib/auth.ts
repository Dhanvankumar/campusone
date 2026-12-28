/* ---------------------------------------------------------------------------
   Demo-grade credentials helpers (client side). Passwords are never stored: only a salted
   PBKDF2 hash. Real authentication needs the backend, which is not connected yet.
--------------------------------------------------------------------------- */

/* ------------------------------ Super Admin account ------------------------------ */
export type SuperAdminAccount = { email: string; salt: string; hash: string }

// Changed passwords are saved here. (Key v2: older, forgotten accounts from earlier versions are ignored.)
export const SUPER_ADMIN_KEY = 'campusone-super-admin-v2'

// The foundation's starting Super Admin. Only a salted hash of the password is kept here, never the password.
// It is used until the password is changed (Forgot password on the login page), after which the changed account takes over.
const SUPER_ADMIN_SEED: SuperAdminAccount = {
  email: 'dhanvankumarspk@gmail.com',
  salt: '3ys8EPEhMoSptxhX7FumvQ==',
  hash: '0v9W3E2sDm/9MpNt+gVMA0bJDtF4OcvFKHJVDTOFL4I=',
}

/** The Super Admin account that can sign in right now: a saved (changed) one, otherwise the starting one. */
export const readSuperAdmin = (): SuperAdminAccount => {
  try {
    const raw = localStorage.getItem(SUPER_ADMIN_KEY)
    const a = raw ? JSON.parse(raw) as Partial<SuperAdminAccount> : null
    if (a && a.email && a.salt && a.hash) return a as SuperAdminAccount
  } catch { /* fall through to the starting account */ }
  return SUPER_ADMIN_SEED
}

export const GMAIL =/^[a-z0-9](?:[a-z0-9._%+-]*[a-z0-9])?@gmail\.com$/i

const toB64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

export async function hashPassword(password: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: fromB64(salt), iterations: 150_000, hash: 'SHA-256' }, key, 256)
  return toB64(new Uint8Array(bits))
}

/** A fresh salt + hash for a password. */
export async function makeCredential(password: string): Promise<{ salt: string; hash: string }> {
  const salt = toB64(crypto.getRandomValues(new Uint8Array(16)))
  return { salt, hash: await hashPassword(password, salt) }
}

/* Password rules: a strong, unique mix of characters */
export const rulesFor = (password: string, email: string) => {
  const name = email.split('@')[0]?.toLowerCase() ?? ''
  return [
    { label: 'At least 10 characters', ok: password.length >= 10 },
    { label: 'One uppercase letter (A–Z)', ok: /[A-Z]/.test(password) },
    { label: 'One lowercase letter (a–z)', ok: /[a-z]/.test(password) },
    { label: 'One number (0–9)', ok: /\d/.test(password) },
    { label: 'One special character (! @ # $ % & *)', ok: /[^A-Za-z0-9\s]/.test(password) },
    { label: 'No spaces', ok: password.length > 0 && !/\s/.test(password) },
    { label: 'Does not contain your email name', ok: password.length > 0 && (name.length < 3 || !password.toLowerCase().includes(name)) },
  ]
}

/** '' when the password is acceptable, otherwise a sentence saying what is missing. */
export const passwordProblem = (password: string, email: string) => {
  const missing = rulesFor(password, email).filter((r) => !r.ok).map((r) => r.label.toLowerCase())
  return missing.length ? `Password needs: ${missing.join('; ')}.` : ''
}

/** A random password that satisfies every rule above (no look-alike characters). */
export function generatePassword(email = '', length = 14): string {
  const pools = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnopqrstuvwxyz', '23456789', '!@#$%&*?']
  const all = pools.join('')
  const rand = (n: number) => {
    const buf = new Uint32Array(1)
    const limit = Math.floor(0x100000000 / n) * n // avoid modulo bias
    do { crypto.getRandomValues(buf) } while (buf[0]! >= limit)
    return buf[0]! % n
  }
  for (let attempt = 0; attempt < 20; attempt++) {
    const chars = pools.map((p) => p[rand(p.length)]!)
    while (chars.length < length) chars.push(all[rand(all.length)]!)
    for (let i = chars.length - 1; i > 0; i--) { const j = rand(i + 1); [chars[i], chars[j]] = [chars[j]!, chars[i]!] }
    const pw = chars.join('')
    if (!passwordProblem(pw, email)) return pw
  }
  return 'Cm' + crypto.randomUUID().replace(/-/g, '').slice(0, 10) + '#7'
}
