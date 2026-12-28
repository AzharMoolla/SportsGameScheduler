import { effectiveTimeZone } from '../../supabase/functions/_shared/civil-time'
import { ProgrammeArt } from './ProgrammeArt'
import { Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAppState } from '../app/state-context'
import { getSupabaseClient } from '../lib/supabase'
import { SportThemeProvider } from '../theme/SportThemeProvider'
import type { SportTheme } from '../theme/themes'

type Result = { event_id: string; title: string; starts_at: string; starts_at_tbd: boolean; sport_key: string; league_name: string | null }
export function GlobalScheduleSearch({ reducedEffects = false, theme }: { reducedEffects?: boolean; theme: SportTheme }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [state, setState] = useState<{ rows: Result[]; loading: boolean; error: boolean }>({ rows: [], loading: false, error: false })
  const [selected, setSelected] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const { prefs } = useAppState()
  const term = query.trim()
  function close() { setOpen(false); requestAnimationFrame(() => trigger.current?.focus()) }
  function visit(row: Result) { setOpen(false); navigate(`/events/${row.event_id}`) }
  useEffect(() => {
    if (!open) return
    const focus = requestAnimationFrame(() => input.current?.focus())
    const overflow = document.body.style.overflow
    const root = trigger.current?.closest<HTMLElement>('#root')
    const wasInert = root?.inert ?? false
    if (root) root.inert = true
    document.body.style.overflow = 'hidden'
    return () => { cancelAnimationFrame(focus); document.body.style.overflow = overflow; if (root) root.inert = wasInert }
  }, [open])
  useEffect(() => {
    if (open) document.getElementById(`schedule-result-${selected}`)?.scrollIntoView({ block: 'nearest' })
  }, [selected, open])
  useEffect(() => {
    if (!open || term.length < 2) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      // Reopening refreshes the same term. Keep its options usable until the response arrives.
      setState(previous => ({ ...previous, loading: true, error: false }))
      void getSupabaseClient().then(async client => {
        if (!client) throw new Error('Search unavailable')
        const { data, error } = await client.rpc('search_public_schedule', { query_text: term }).abortSignal(controller.signal)
        if (error) throw error
        if (!controller.signal.aborted) { setState({ rows: (data ?? []) as Result[], loading: false, error: false }); setSelected(0) }
      }).catch(() => { if (!controller.signal.aborted) setState({ rows: [], loading: false, error: true }) })
    }, 250)
    return () => { clearTimeout(timer); controller.abort() }
  }, [open, term])
  return <>
    <button ref={trigger} type="button" aria-label="Search sports schedules" aria-expanded={open} aria-controls="global-schedule-search" onClick={() => setOpen(value => !value)}
      aria-haspopup="dialog" className="flex h-11 w-11 items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/10 text-ink transition-colors hover:bg-primary/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:w-auto md:px-3"><Search size={19} /><span className="hidden text-sm font-semibold md:inline">Search</span></button>
    {createPortal(<SportThemeProvider theme={theme}><AnimatePresence>{open && <motion.div className="fixed inset-0 z-[100] overflow-y-auto px-3 pb-6 pt-[max(5rem,env(safe-area-inset-top))] sm:pt-[min(18vh,9rem)]"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reducedEffects ? 0 : 0.16 }}>
      <div aria-hidden="true" onClick={close} className="fixed inset-0 bg-black/35" style={{ backdropFilter: reducedEffects ? undefined : 'blur(5px)' }} />
      <motion.div ref={panel} id="global-schedule-search" role="dialog" aria-modal="true" aria-label="Search sports schedules" onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); close() }
      if (event.key === 'Tab') {
        const controls = panel.current?.querySelectorAll<HTMLElement>('input, button:not([tabindex="-1"])')
        if (controls?.length) {
          event.preventDefault()
          const current = Array.from(controls).findIndex(control => control === document.activeElement)
          controls[(current + (event.shiftKey ? -1 : 1) + controls.length) % controls.length]?.focus()
        }
      }
    }} initial={{ y: reducedEffects ? 0 : -8 }} animate={{ y: 0 }} exit={{ y: reducedEffects ? 0 : -4 }} transition={{ duration: reducedEffects ? 0 : 0.18, ease: 'easeOut' }} className="relative mx-auto w-full max-w-2xl">
      <div role="search" aria-label="Search upcoming fixtures" className="flex items-center gap-2 rounded-full border border-primary/25 bg-surface p-1.5 pl-4 shadow-xl focus-within:ring-2 focus-within:ring-primary/40"><Search size={20} aria-hidden="true" className="shrink-0 text-primary" /><input ref={input} type="search" value={query} maxLength={80} placeholder="Team, player, league or event" aria-label="Team, player, league or event"
        role="combobox" aria-autocomplete="list" aria-expanded={term.length >= 2 && state.rows.length > 0} aria-controls="schedule-search-results" aria-activedescendant={state.rows[selected] ? `schedule-result-${selected}` : undefined}
        onChange={event => {
          const next = event.target.value.trim()
          setQuery(event.target.value)
          if (next !== term) {
            setSelected(0)
            setState({ rows: [], loading: next.length >= 2, error: false })
          }
        }}
        onKeyDown={event => {
          if (event.key === 'ArrowDown') { event.preventDefault(); setSelected(value => Math.max(0, Math.min(value + 1, state.rows.length - 1))) }
          if (event.key === 'ArrowUp') { event.preventDefault(); setSelected(value => Math.max(0, value - 1)) }
          if (event.key === 'Enter' && state.rows[selected]) { event.preventDefault(); visit(state.rows[selected]) }
        }} className="min-w-0 flex-1 rounded-full bg-transparent px-1 py-3 text-base text-ink placeholder:text-muted focus-visible:outline-none" />
        <button type="button" aria-label="Close search" onClick={close} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary"><X size={18} /></button></div>
      <p className="mx-3 my-3 rounded-full bg-surface px-4 py-2 text-xs text-muted shadow-sm" role="status">{term.length < 2 ? 'Search upcoming fixtures across all sports.' : state.loading ? 'Searching…' : state.error ? 'Search is unavailable. Try again or browse sports.' : state.rows.length ? `${state.rows.length === 12 ? 'First 12' : state.rows.length} upcoming events` : 'No upcoming events found in our published coverage.'}</p>
      <ul id="schedule-search-results" role="listbox" aria-label="Upcoming events" className="silbo-scrollbar max-h-[min(55svh,32rem)] space-y-2 overflow-y-auto p-1">
        {term.length >= 2 && state.rows.map((row, index) => <motion.li key={row.event_id} role="presentation"
          initial={{ opacity: reducedEffects ? 1 : 0, y: reducedEffects ? 0 : 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedEffects ? 0 : 0.14, delay: reducedEffects ? 0 : Math.min(index, 5) * 0.015 }}>
          <button id={`schedule-result-${index}`} type="button" role="option" tabIndex={-1} aria-selected={selected === index} onClick={() => visit(row)} onPointerMove={() => setSelected(index)}
            className={`w-full rounded-[2rem] border bg-surface px-5 py-3 text-left shadow-md transition-colors motion-reduce:transition-none ${selected === index ? 'border-primary/60 ring-1 ring-primary/30' : 'border-primary/15 hover:border-primary/40'}`}>
            <ProgrammeArt sportKey={row.sport_key ?? "custom"} />
            <span className="block text-sm font-semibold text-ink">{row.title}</span>
            <span className="mt-1 block text-xs text-muted">{row.league_name ?? row.sport_key} · {new Intl.DateTimeFormat(prefs.locale || 'en', { month: 'short', day: 'numeric', ...(row.starts_at_tbd ? { timeZone: 'UTC' } : { timeZone: effectiveTimeZone(prefs.timezone, new Date(row.starts_at)), hour: 'numeric', minute: '2-digit' }) }).format(new Date(row.starts_at))}{row.starts_at_tbd ? ' · Time TBD' : ''}</span>
          </button>
        </motion.li>)}
      </ul>
      </motion.div>
    </motion.div>}</AnimatePresence></SportThemeProvider>, document.body)}
  </>
}
