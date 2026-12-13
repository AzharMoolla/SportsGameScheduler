import { Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppState } from '../app/state-context'
import { getSupabaseClient } from '../lib/supabase'

type Result = { event_id: string; title: string; starts_at: string; starts_at_tbd: boolean; sport_key: string; league_name: string | null }
export function GlobalScheduleSearch() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [state, setState] = useState<{ rows: Result[]; loading: boolean; error: boolean }>({ rows: [], loading: false, error: false })
  const [selected, setSelected] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const container = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const { prefs } = useAppState()
  const term = query.trim()
  function close() { setOpen(false); trigger.current?.focus() }
  function visit(row: Result) { setOpen(false); navigate(`/events/${row.event_id}`) }
  useEffect(() => {
    if (!open) return
    input.current?.focus()
    const outside = (event: PointerEvent) => { if (!container.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  useEffect(() => {
    if (!open || term.length < 2) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      setState({ rows: [], loading: true, error: false })
      void getSupabaseClient().then(async client => {
        if (!client) throw new Error('Search unavailable')
        const { data, error } = await client.rpc('search_public_schedule', { query_text: term }).abortSignal(controller.signal)
        if (error) throw error
        if (!controller.signal.aborted) { setState({ rows: (data ?? []) as Result[], loading: false, error: false }); setSelected(0) }
      }).catch(() => { if (!controller.signal.aborted) setState({ rows: [], loading: false, error: true }) })
    }, 250)
    return () => { clearTimeout(timer); controller.abort() }
  }, [open, term])
  return <div className="relative" ref={container}>
    <button ref={trigger} type="button" aria-label="Search sports schedules" aria-expanded={open} aria-controls="global-schedule-search" onClick={() => setOpen(value => !value)}
      className="flex h-11 w-11 items-center justify-center rounded-lg border border-primary/20 text-primary transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><Search size={18} /></button>
    {open && <div id="global-schedule-search" role="search" aria-label="Search sports schedules" onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); close() }
    }} className="fixed inset-x-3 top-16 z-50 rounded-xl border border-primary/25 bg-surface p-3 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[25rem]">
      <div className="flex items-center gap-2"><input ref={input} type="search" value={query} maxLength={80} placeholder="Team, player, league or event" aria-label="Team, player, league or event"
        role="combobox" aria-autocomplete="list" aria-expanded={term.length >= 2 && state.rows.length > 0} aria-controls="schedule-search-results" aria-activedescendant={state.rows[selected] ? `schedule-result-${selected}` : undefined}
        onChange={event => { setQuery(event.target.value); setState({ rows: [], loading: event.target.value.trim().length >= 2, error: false }) }}
        onKeyDown={event => {
          if (event.key === 'ArrowDown') { event.preventDefault(); setSelected(value => Math.max(0, Math.min(value + 1, state.rows.length - 1))) }
          if (event.key === 'ArrowUp') { event.preventDefault(); setSelected(value => Math.max(0, value - 1)) }
          if (event.key === 'Enter' && state.rows[selected]) { event.preventDefault(); visit(state.rows[selected]) }
        }} className="min-w-0 flex-1 rounded-lg border border-primary/20 bg-page px-3 py-2 text-base text-ink focus-visible:outline-2 focus-visible:outline-primary" />
        <button type="button" aria-label="Close search" onClick={close} className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-primary/10"><X size={18} /></button></div>
      <p className="px-1 py-2 text-xs text-muted" role="status">{term.length < 2 ? 'Search upcoming fixtures across all sports.' : state.loading ? 'Searching…' : state.error ? 'Search is unavailable. Try again or browse sports.' : state.rows.length ? `${state.rows.length === 12 ? 'First 12' : state.rows.length} upcoming events` : 'No upcoming events found in our published coverage.'}</p>
      <ul id="schedule-search-results" role="listbox" aria-label="Upcoming events" className="silbo-scrollbar max-h-[55svh] space-y-1 overflow-y-auto">
        {term.length >= 2 && state.rows.map((row, index) => <li key={row.event_id}>
          <button id={`schedule-result-${index}`} type="button" role="option" aria-selected={selected === index} onClick={() => visit(row)} onPointerMove={() => setSelected(index)}
            className={`w-full rounded-lg border px-3 py-2 text-left ${selected === index ? 'border-primary/30 bg-primary/10' : 'border-transparent hover:bg-primary/5'}`}>
            <span className="block text-sm font-semibold text-ink">{row.title}</span>
            <span className="mt-1 block text-xs text-muted">{row.league_name ?? row.sport_key} · {new Intl.DateTimeFormat(prefs.locale || 'en', { month: 'short', day: 'numeric', ...(row.starts_at_tbd ? { timeZone: 'UTC' } : { timeZone: prefs.timezone, hour: 'numeric', minute: '2-digit' }) }).format(new Date(row.starts_at))}{row.starts_at_tbd ? ' · Time TBD' : ''}</span>
          </button>
        </li>)}
      </ul>
    </div>}
  </div>
}
