/**
 * A small message that pops up for a few seconds, then goes away.
 * When a form box is focused it appears right below that box; otherwise at the top of the screen.
 */
let current: HTMLDivElement | null = null
let timer = 0

export function showToast(message: string, ms = 4000) {
  if (typeof document === 'undefined') return
  current?.remove()
  window.clearTimeout(timer)

  const el = document.createElement('div')
  el.setAttribute('role', 'alert')
  el.textContent = message
  el.className =
    'fixed z-[100] max-w-[92vw] rounded-xl border border-[#f1b8b3] bg-[#fce8e6] px-4 py-2.5 text-[13px] font-medium text-[#b3261e] shadow-lg transition-all duration-200 opacity-0 translate-y-1'
  el.style.pointerEvents = 'none'
  document.body.appendChild(el)
  current = el

  // sit right under the box being typed in (or above it when there is no room below)
  const box = document.activeElement
  if (box instanceof HTMLElement && (box.tagName === 'INPUT' || box.tagName === 'TEXTAREA')) {
    const r = box.getBoundingClientRect()
    const h = el.offsetHeight
    const below = r.bottom + 6 + h < window.innerHeight
    el.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - el.offsetWidth - 8))}px`
    el.style.top = `${below ? r.bottom + 6 : Math.max(8, r.top - 6 - h)}px`
  } else {
    el.style.left = '50%'
    el.style.top = '20px'
    el.style.transform = 'translateX(-50%)'
  }
  requestAnimationFrame(() => { el.classList.remove('opacity-0', 'translate-y-1') })

  timer = window.setTimeout(() => {
    el.classList.add('opacity-0', 'translate-y-1')
    window.setTimeout(() => { el.remove(); if (current === el) current = null }, 220)
  }, ms)
}
