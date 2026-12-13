import { useEffect, useState } from 'react'

const key = 'silbo.reduce-effects'
const read = () => { try { return localStorage.getItem(key) === 'true' } catch { return false } }

// Per-device: a slow laptop should not change another device's display preference.
export function useReducedEffects() {
  const [selected, setSelected] = useState(read)
  const [system, setSystem] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const reduced = system || selected
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setSystem(media.matches)
    const storage = (event: StorageEvent) => { if (event.key === key || event.key === null) setSelected(read()) }
    media.addEventListener('change', sync)
    window.addEventListener('storage', storage)
    return () => { media.removeEventListener('change', sync); window.removeEventListener('storage', storage) }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.reducedEffects = String(reduced)
    return () => { delete document.documentElement.dataset.reducedEffects }
  }, [reduced])
  const toggle = () => {
    if (system) return
    const next = !selected
    setSelected(next)
    try { localStorage.setItem(key, String(next)) } catch { /* Works for this visit if storage is unavailable. */ }
  }
  return { reduced, system, toggle }
}
