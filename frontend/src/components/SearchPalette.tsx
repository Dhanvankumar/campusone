import { Clock, CornerDownLeft, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useScope, type Row } from '../lib/hooks'
import { Avatar, StatusBadge } from './ui'
import { matchesQuery, normText, studentSearchText } from '../lib/search'
import { cn } from '../lib/utils'

/**
 * Rank a student against a multi-word query. Every word must match somewhere (name, parents, roll, phone,
 * email, college, course, session...). Capital letters, accents and special characters do not matter.
 */
function score(r: Row, query: string): number {
  if (!matchesQuery(studentSearchText(r), query)) return 0
  const tokens = normText(query).split(' ').filter(Boolean)
  const name = normText(r.student.name)
  const roll = normText(r.student.roll)
  return 1 + tokens.reduce((s, t) => s + 1 + (roll.startsWith(t) ? 6 : 0) + (name.startsWith(t) ? 4 : 0), 0)
}

const RECENT_KEY = 'campusone-recent-searches'
const MAX_RECENT = 8
const readRecent = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, MAX_RECENT) : []
  } catch { return [] }
}

export function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { searchRows } = useScope()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const [recent, setRecent] = useState<string[]>(readRecent)
  const nav = useNavigate()
  const listRef = useRef<HTMLUListElement>(null)

  const results = useMemo(() => {
    if (!normText(q)) return []
    return searchRows
      .map((r) => ({ r, s: score(r, q) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 12)
      .map((x) => x.r)
  }, [q, searchRows])

  useEffect(() => { if (open) { setQ(''); setActive(0) } }, [open])
  useEffect(() => { setActive(0) }, [q])
  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [active])

  if (!open) return null

  const saveRecent = (list: string[]) => {
    setRecent(list)
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)) } catch { /* storage full or blocked: keep in memory only */ }
  }
  const remember = () => {
    const term = q.trim()
    if (term) saveRecent([term, ...recent.filter((x) => x.toLowerCase() !== term.toLowerCase())].slice(0, MAX_RECENT))
  }

  const go = (r: Row) => { remember(); onClose(); nav(`/students/${r.student.id}`) }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, results.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)) }
    else if (e.key === 'Enter' && results[active]) go(results[active]!)
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-start bg-slate-900/30 px-4 pt-[12vh] backdrop-blur-[2px]" onMouseDown={onClose}>
      <div
        role="dialog" aria-modal="true" aria-label="Search students"
        onMouseDown={(e) => e.stopPropagation()}
        className="mx-auto w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-4 text-faint" />
          <input
            autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
            placeholder="Search by name, roll number, father's name, course…"
            className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint"
          />
          <kbd className="rounded-md border border-line px-1.5 py-0.5 text-[11px] text-faint">Esc</kbd>
        </div>

        {!q.trim() ? (
          <div className="p-2">
            <div className="flex items-center justify-between px-3 pb-1 pt-2">
              <p className="text-[11px] font-medium uppercase tracking-wide text-faint">Recent searches</p>
              {recent.length > 0 && (
                <button type="button" onClick={() => saveRecent([])} className="cursor-pointer text-[11px] font-medium text-muted transition-colors hover:text-night-900">Clear all</button>
              )}
            </div>
            {recent.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm text-muted">No recent searches yet. Start typing to find a student.</p>
            ) : (
              <ul>
                {recent.map((term) => (
                  <li key={term} className="group flex items-center rounded-xl transition-colors hover:bg-brand-50">
                    <button type="button" onClick={() => setQ(term)} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 px-3 py-2.5 text-left">
                      <Clock className="size-4 shrink-0 text-faint" />
                      <span className="truncate text-sm text-night-900">{term}</span>
                    </button>
                    <button
                      type="button" aria-label={`Remove ${term}`}
                      onClick={() => saveRecent(recent.filter((x) => x !== term))}
                      className="mr-2 grid size-7 cursor-pointer place-items-center rounded-lg text-faint opacity-0 transition hover:bg-white hover:text-night-900 focus-visible:opacity-100 group-hover:opacity-100"
                    ><X className="size-3.5" /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : results.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted">No student found for “{q}”.</p>
        ) : (
          <ul ref={listRef} className="max-h-[50vh] overflow-auto p-2">
            {results.map((r, i) => (
              <li key={r.student.id}>
                <button
                  onMouseEnter={() => setActive(i)} onClick={() => go(r)}
                  className={cn('flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left', i === active && 'bg-brand-50')}
                >
                  <Avatar name={r.student.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{r.student.name}</span>
                    <span className="block truncate text-xs text-muted">
                      <span className="font-mono">{r.student.roll}</span> · S/o {r.student.fatherName} · {r.course.name} · {r.college.name}
                    </span>
                  </span>
                  <StatusBadge status={r.status} />
                  {i === active && <CornerDownLeft className="size-3.5 text-brand-600" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
