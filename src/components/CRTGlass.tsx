import { useEffect, useRef } from 'react'

// Decoration only: no account data, persistence, network calls or React pointer updates.
export function CRTGlass({ reducedEffects = false }: { reducedEffects?: boolean }) {
  const surface = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = surface.current
    if (!root) return
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0, attached = false, active = false, x = 0, y = 0
    const clear = () => {
      if (frame) { cancelAnimationFrame(frame); frame = 0 }
      delete document.documentElement.dataset.cursorEdge
      if (active) { active = false; root.style.setProperty('--edge-power', '0') }
    }
    const paint = () => {
      frame = 0
      const distance = Math.min(x, window.innerWidth - x)
      if (distance > 120 || document.hidden || !finePointer.matches || reduced.matches) { clear(); return }
      active = true
      root.dataset.edge = x < window.innerWidth / 2 ? 'left' : 'right'
      document.documentElement.dataset.cursorEdge = root.dataset.edge
      root.style.setProperty('--edge-y', `${Math.round(y)}px`)
      root.style.setProperty('--edge-power', String(Math.max(0, 1 - distance / 120)))
    }
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      x = event.clientX; y = event.clientY
      if (Math.min(x, window.innerWidth - x) > 120) {
        if (frame) { cancelAnimationFrame(frame); frame = 0 }
        clear(); return
      }
      if (!frame) frame = requestAnimationFrame(paint)
    }
    const leave = (event: PointerEvent) => { if (!event.relatedTarget) clear() }
    const sync = () => {
      const enabled = finePointer.matches && !reduced.matches && !reducedEffects
      if (enabled && !attached) {
        window.addEventListener('pointermove', move, { passive: true })
        window.addEventListener('pointerout', leave)
        attached = true
      } else if (!enabled && attached) {
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerout', leave)
        attached = false
      }
      clear()
    }
    sync()
    finePointer.addEventListener('change', sync)
    reduced.addEventListener('change', sync)
    window.addEventListener('blur', clear)
    document.addEventListener('visibilitychange', clear)
    return () => {
      clear()
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerout', leave)
      window.removeEventListener('blur', clear)
      document.removeEventListener('visibilitychange', clear)
      finePointer.removeEventListener('change', sync)
      reduced.removeEventListener('change', sync)
    }
  }, [reducedEffects])
  return <div ref={surface} className="crt-glass" aria-hidden="true"><span className="crt-edge-glint" /></div>
}
