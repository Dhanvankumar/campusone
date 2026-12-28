import { X } from 'lucide-react'
import { useEffect, type ComponentProps, type ReactNode } from 'react'
import type { FeeStatus } from '../lib/types'
import { STATUS_LABEL, cn } from '../lib/utils'

/** Soft, faded gold for secondary actions like Print: calm at rest, deepens on hover. */
export const PRINT_BTN = 'bg-none! bg-[#efe2b8] text-[#6b5320] shadow-none! hover:bg-[#d8bd72] hover:text-night-900 hover:shadow-md!'

export function Button({
  variant = 'primary', size = 'md', className, ...p
}: ComponentProps<'button'> & { variant?: 'primary' | 'outline' | 'ghost' | 'danger'; size?: 'sm' | 'md' }) {
  return (
    <button
      {...p}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold tracking-[-0.005em] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
        size === 'sm' ? 'h-8 px-3 text-[13px]' : 'h-11 px-5 text-[14.5px]',
        variant === 'primary' && 'bg-gradient-to-b from-accent-400 to-accent-500 text-night-900 shadow-[0_1px_0_rgba(255,255,255,0.5)_inset,0_6px_16px_-6px_rgba(143,111,53,0.55)] hover:from-accent-300 hover:to-accent-400 hover:shadow-[0_1px_0_rgba(255,255,255,0.5)_inset,0_10px_22px_-8px_rgba(143,111,53,0.6)]',
        variant === 'outline' && 'border border-line bg-cream-50 text-ink shadow-sm hover:border-accent-300 hover:bg-accent-50 hover:shadow-md',
        variant === 'ghost' && 'text-muted hover:bg-black/5 hover:text-ink',
        variant === 'danger' && 'bg-rose-50 text-rose-700 hover:bg-rose-50/70',
        className,
      )}
    />
  )
}

export const Card = ({ className, ...p }: ComponentProps<'div'>) => (
  <div {...p} className={cn('rounded-[20px] border border-line/80 bg-cream-50 shadow-[0_1px_2px_rgba(10,12,16,0.04),0_12px_32px_-12px_rgba(10,12,16,0.10)] transition-all duration-300 ease-out hover:shadow-[0_2px_6px_rgba(10,12,16,0.05),0_24px_52px_-16px_rgba(10,12,16,0.2)]', className)} />
)

const TONES = {
  mint: 'bg-mint-50 text-mint-700',
  amber: 'bg-amber-50 text-amber-700',
  rose: 'bg-rose-50 text-rose-700',
  brand: 'bg-brand-50 text-brand-700',
  slate: 'bg-slate-100 text-slate-600',
}
export const Badge = ({ tone = 'slate', children }: { tone?: keyof typeof TONES; children: ReactNode }) => (
  <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', TONES[tone])}>
    {children}
  </span>
)

const STATUS_TONE: Record<FeeStatus, keyof typeof TONES> = { paid: 'mint', partial: 'amber', pending: 'rose' }
export const StatusBadge = ({ status }: { status: FeeStatus }) => (
  <Badge tone={STATUS_TONE[status]}>
    <span className="size-1.5 rounded-full bg-current" />
    {STATUS_LABEL[status]}
  </Badge>
)

export const Avatar = ({ name, size = 36, src }: { name: string; size?: number; src?: string }) => (
  <span
    style={{ width: size, height: size, fontSize: size * 0.36 }}
    className="inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-brand-50 font-semibold text-brand-700"
  >
    {src
      ? <img src={src} alt="" className="size-full object-cover" />
      : name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
  </span>
)

export function PageHeader({ title, sub, action }: { title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-3 print:hidden">
      <div>
        <h1 className="text-[30px] font-semibold leading-tight text-night-900 sm:text-[34px]">{title}</h1>
        {sub && <p className="mt-1.5 text-[15px] text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <Card className="p-6 transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-champagne-300 hover:shadow-[0_2px_6px_rgba(10,12,16,0.06),0_26px_50px_-14px_rgba(10,12,16,0.28)]">
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-faint">{label}</p>
      <p className="mt-3 text-[28px] font-bold leading-none tracking-tight text-night-900 tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-faint">{hint}</p>}
    </Card>
  )
}

export function Progress({ value }: { value: number }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
      <div
        className={cn('h-full rounded-full transition-all', value >= 100 ? 'bg-mint-700/80' : 'bg-brand-500')}
        style={{ width: `${Math.min(value, 100)}%` }}
      />
    </div>
  )
}

export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="px-6 py-14 text-center text-sm text-muted">{children}</div>
)

const fieldBase =
  'h-11 w-full rounded-xl border border-[#aebdb4] bg-cream-50 px-3.5 text-[14.5px] font-medium text-night-900 outline-none transition-colors duration-150 placeholder:text-faint hover:border-accent-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-100'

export const Input = ({ className, ...p }: ComponentProps<'input'>) => <input {...p} className={cn(fieldBase, className)} />
export const Select = ({ className, ...p }: ComponentProps<'select'>) => (
  <select {...p} className={cn(fieldBase, 'cursor-pointer pr-8', className)} />
)

/** Email input with a one-tap "@gmail.com" completion while the address has no domain yet. */
export function EmailInput({ value, onChange, className, ...p }: Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type'> & { value: string; onChange: (v: string) => void }) {
  const local = value.split('@')[0]!
  const needsDomain = value.trim() !== '' && (!value.includes('@') || value.endsWith('@'))
  return (
    <>
      <input {...p} type="email" value={value} onChange={(e) => onChange(e.target.value)} className={cn(fieldBase, className)} />
      {needsDomain && (
        <button
          type="button" onClick={() => onChange(`${local}@gmail.com`)}
          className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#aebdb4] bg-white px-3 py-1 text-[12.5px] font-medium text-[#0d4a33] transition-colors hover:border-[#0d4a33] hover:bg-[#e8efeb]"
        >
          <span className="font-semibold">{local}</span>@gmail.com
        </button>
      )}
    </>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-slate-600">
        {label.endsWith('*') ? <>{label.slice(0, -1).trimEnd()} <span className="font-semibold text-[#d93025]">*</span></> : label}
      </span>
      {children}
    </label>
  )
}

/** `pinned` content sits under the title and stays visible while the rest of the popup scrolls. */
export function Modal({ open, onClose, title, children, pinned, wide, xl }: { open: boolean; onClose: () => void; title: string; children: ReactNode; pinned?: ReactNode; wide?: boolean; xl?: boolean }) {
  wide = wide || xl
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className={cn('fixed inset-0 z-50 grid place-items-end bg-slate-900/30 p-3 backdrop-blur-[2px] sm:place-items-center sm:p-4', xl && 'lg:pl-[calc(272px+0.75rem)] sm:p-3')} onMouseDown={onClose}>
      {/* outer shell clips to the rounded corners; the inner box scrolls with a slim scrollbar */}
      <div className={cn('w-full overflow-hidden rounded-3xl bg-cream-50 shadow-xl', xl ? 'sm:max-w-[88rem]' : wide ? 'sm:max-w-3xl' : 'sm:max-w-md')}>
      <div
        role="dialog" aria-modal="true" aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className={cn('max-h-[calc(100dvh-1.5rem)] overflow-auto p-6 [scrollbar-color:#aebdb4_transparent] [scrollbar-width:thin]', xl ? 'sm:max-h-[96dvh] sm:p-10' : wide ? 'sm:max-h-[92dvh] sm:p-8' : 'sm:max-h-[92dvh]')}
      >
        {/* header stays put while the content scrolls */}
        <div className={cn('sticky -top-6 z-10 -mx-6 -mt-6 mb-5 border-b border-transparent bg-cream-50 px-6 pb-3 pt-6', xl ? 'sm:-top-10 sm:-mx-10 sm:-mt-10 sm:px-10 sm:pt-10' : wide && 'sm:-top-8 sm:-mx-8 sm:-mt-8 sm:px-8 sm:pt-8')}>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-night-900">{title}</h2>
            <button
              type="button" onClick={onClose} aria-label="Close"
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-[#aebdb4] bg-white text-night-900 shadow-sm transition-all duration-200 hover:border-night-900 hover:bg-night-900 hover:text-white"
            >
              <X className="size-4" strokeWidth={2.4} />
            </button>
          </div>
          {pinned && <div className="mt-4 border-b border-line pb-4">{pinned}</div>}
        </div>
        {children}
      </div>
      </div>
    </div>
  )
}

export const Table = ({ children }: { children: ReactNode }) => (
  <div className="overflow-x-auto"><table className="w-full text-left text-sm">{children}</table></div>
)
export const Th = ({ className, ...p }: ComponentProps<'th'>) => (
  <th {...p} className={cn('whitespace-nowrap border-b border-line bg-canvas/60 px-4 py-3 text-[11px] sm:px-5 font-semibold uppercase tracking-[0.1em] text-faint', className)} />
)
export const Td = ({ className, ...p }: ComponentProps<'td'>) => (
  <td {...p} className={cn('border-b border-line/70 px-4 py-4 text-[14.5px] sm:px-5', className)} />
)
