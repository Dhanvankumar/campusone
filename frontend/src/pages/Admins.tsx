import { Check, Copy, KeyRound, Pencil, Plus, Power, RefreshCw, Trash2 } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { GMAIL, generatePassword, makeCredential, passwordProblem, readSuperAdmin } from '../lib/auth'
import { useStore } from '../lib/store'
import { Avatar, Badge, Button, Card, Empty, Field, Input, Modal, PageHeader, Select, Table, Td, Th } from '../components/ui'

type ModalState = { kind: 'add' } | { kind: 'edit' | 'password' | 'delete'; id: string } | null

const superAdminEmail = () => readSuperAdmin().email

const fmtDate = (iso?: string, time = false) =>
  iso ? new Date(iso).toLocaleString('en-IN', time ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

/** Password box for the Super Admin: type one or generate a strong one, and copy it to share with the Admin. */
function PasswordBox({ value, onChange, email }: { value: string; onChange: (v: string) => void; email: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setCopied(true); window.setTimeout(() => setCopied(false), 1500) } catch { /* clipboard blocked */ }
  }
  return (
    <div className="flex gap-2">
      <Input value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off" spellCheck={false} placeholder="Strong password" className="selectable font-mono" required />
      <Button type="button" variant="outline" className="shrink-0 px-3" onClick={() => onChange(generatePassword(email))} title="Generate a strong password" aria-label="Generate a strong password"><RefreshCw className="size-4" /></Button>
      <Button type="button" variant="outline" className="shrink-0 px-3" onClick={copy} disabled={!value} title="Copy password" aria-label="Copy password">{copied ? <Check className="size-4" /> : <Copy className="size-4" />}</Button>
    </div>
  )
}

const BLANK = { name: '', email: '', collegeId: '', password: '' }

export default function Admins() {
  const { admins, colleges, addAdmin, updateAdmin, deleteAdmin } = useStore()
  const [modal, setModal] = useState<ModalState>(null)
  const [f, setF] = useState(BLANK)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const target = modal && modal.kind !== 'add' ? admins.find((a) => a.id === modal.id) : undefined
  const collegeName = (id: string) => colleges.find((c) => c.id === id)?.name ?? 'Unknown college'
  const rows = useMemo(() => [...admins].sort((a, b) => a.name.localeCompare(b.name)), [admins])

  const close = () => { setModal(null); setF(BLANK); setError(''); setBusy(false) }
  const open = (m: Exclude<ModalState, null>) => {
    const a = m.kind === 'add' ? undefined : admins.find((x) => x.id === m.id)
    setF(a ? { name: a.name, email: a.email, collegeId: a.collegeId, password: '' } : { ...BLANK, collegeId: colleges[0]?.id ?? '' })
    setError(''); setModal(m)
  }

  /** '' when the name / Gmail / college are fine. `selfId` is the admin being edited, if any. */
  const detailsProblem = (selfId?: string) => {
    const email = f.email.trim().toLowerCase()
    if (f.name.trim().length < 2) return 'Enter the Admin’s name.'
    if (!GMAIL.test(email)) return 'Enter a valid Gmail address (for example, name@gmail.com).'
    if (email === superAdminEmail()) return 'That Gmail belongs to the Super Admin. Use a different one.'
    if (admins.some((a) => a.id !== selfId && a.email === email)) return 'Another Admin already uses this Gmail.'
    if (!colleges.some((c) => c.id === f.collegeId)) return 'Choose a college.'
    return ''
  }

  const submitAdd = async (e: FormEvent) => {
    e.preventDefault()
    const problem = detailsProblem() || passwordProblem(f.password, f.email)
    if (problem) return setError(problem)
    setBusy(true)
    const cred = await makeCredential(f.password)
    addAdmin({ name: f.name.trim(), email: f.email.trim().toLowerCase(), collegeId: f.collegeId, ...cred })
    close()
  }

  const submitEdit = (e: FormEvent) => {
    e.preventDefault()
    if (!target) return
    const problem = detailsProblem(target.id)
    if (problem) return setError(problem)
    updateAdmin(target.id, { name: f.name.trim(), email: f.email.trim().toLowerCase(), collegeId: f.collegeId })
    close()
  }

  const submitPassword = async (e: FormEvent) => {
    e.preventDefault()
    if (!target) return
    const problem = passwordProblem(f.password, target.email)
    if (problem) return setError(problem)
    setBusy(true)
    updateAdmin(target.id, await makeCredential(f.password))
    close()
  }

  return (
    <>
      <PageHeader
        title="Admins" sub="Create, update, disable or remove the Admin of each college. Only you, the Super Admin, can do this."
        action={<Button onClick={() => open({ kind: 'add' })} disabled={colleges.length === 0}><Plus className="size-4" />Add admin</Button>}
      />
      <Card>
        {rows.length === 0 ? <Empty>No Admins yet. Add one and give them their Gmail and password.</Empty> : (
          <Table>
            <thead><tr><Th>Admin</Th><Th>College</Th><Th>Status</Th><Th>Last login</Th><Th>Created</Th><Th className="text-right">Manage</Th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <Td>
                    <span className="flex items-center gap-3">
                      <Avatar name={a.name} size={32} />
                      <span><span className="block font-medium">{a.name}</span><span className="block text-xs text-muted">{a.email}</span></span>
                    </span>
                  </Td>
                  <Td className="text-muted">{collegeName(a.collegeId)}</Td>
                  <Td>{a.active ? <Badge tone="mint">Active</Badge> : <Badge tone="rose">Disabled</Badge>}</Td>
                  <Td className="text-muted">{fmtDate(a.lastLogin, true)}</Td>
                  <Td className="text-muted">{fmtDate(a.createdAt)}</Td>
                  <Td>
                    <span className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => open({ kind: 'edit', id: a.id })} title="Edit details" aria-label={`Edit ${a.name}`}><Pencil className="size-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => open({ kind: 'password', id: a.id })} title="Reset password" aria-label={`Reset password for ${a.name}`}><KeyRound className="size-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => updateAdmin(a.id, { active: !a.active })} title={a.active ? 'Disable sign-in' : 'Enable sign-in'} aria-label={a.active ? `Disable ${a.name}` : `Enable ${a.name}`}><Power className="size-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => open({ kind: 'delete', id: a.id })} title="Delete admin" aria-label={`Delete ${a.name}`} className="hover:bg-rose-50 hover:text-rose-700"><Trash2 className="size-4" /></Button>
                    </span>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Modal open={modal?.kind === 'add'} onClose={close} title="Add admin">
        <form onSubmit={submitAdd} className="space-y-4">
          <Field label="Name"><Input value={f.name} onChange={(e) => { setF({ ...f, name: e.target.value }); setError('') }} autoFocus required /></Field>
          <Field label="Gmail address"><Input type="email" value={f.email} placeholder="name@gmail.com" onChange={(e) => { setF({ ...f, email: e.target.value }); setError('') }} required /></Field>
          <Field label="College">
            <Select value={f.collegeId} onChange={(e) => setF({ ...f, collegeId: e.target.value })}>
              {colleges.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.short})</option>)}
            </Select>
          </Field>
          <Field label="Password"><PasswordBox value={f.password} onChange={(v) => { setF({ ...f, password: v }); setError('') }} email={f.email} /></Field>
          {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}>Create admin</Button>
          <p className="text-center text-[11px] leading-5 text-muted">Copy the password and share it with the Admin. It is stored only as a hash — you cannot see it again later.</p>
        </form>
      </Modal>

      <Modal open={modal?.kind === 'edit' && !!target} onClose={close} title="Edit admin">
        <form onSubmit={submitEdit} className="space-y-4">
          <Field label="Name"><Input value={f.name} onChange={(e) => { setF({ ...f, name: e.target.value }); setError('') }} autoFocus required /></Field>
          <Field label="Gmail address"><Input type="email" value={f.email} onChange={(e) => { setF({ ...f, email: e.target.value }); setError('') }} required /></Field>
          <Field label="College">
            <Select value={f.collegeId} onChange={(e) => setF({ ...f, collegeId: e.target.value })}>
              {colleges.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.short})</option>)}
            </Select>
          </Field>
          {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">{error}</p>}
          <Button type="submit" className="w-full">Save changes</Button>
        </form>
      </Modal>

      <Modal open={modal?.kind === 'password' && !!target} onClose={close} title="Reset password">
        <form onSubmit={submitPassword} className="space-y-4">
          <p className="text-sm text-muted">Set a new password for <strong className="text-night-900">{target?.name}</strong> ({target?.email}). Their old password stops working.</p>
          <Field label="New password"><PasswordBox value={f.password} onChange={(v) => { setF({ ...f, password: v }); setError('') }} email={target?.email ?? ''} /></Field>
          {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}>Update password</Button>
        </form>
      </Modal>

      <Modal open={modal?.kind === 'delete' && !!target} onClose={close} title="Delete admin?">
        <p className="text-sm leading-6 text-muted">
          <strong className="text-night-900">{target?.name}</strong> ({target?.email}) will be removed and can no longer sign in. Their college’s students and payments are not affected.
        </p>
        <div className="mt-5 flex gap-3">
          <Button variant="outline" className="flex-1" onClick={close}>Cancel</Button>
          <Button variant="danger" className="flex-1" onClick={() => { if (target) deleteAdmin(target.id); close() }}><Trash2 className="size-4" />Delete</Button>
        </div>
      </Modal>
    </>
  )
}
