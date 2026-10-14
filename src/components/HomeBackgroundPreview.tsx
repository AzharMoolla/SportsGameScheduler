import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { VenueBackground } from './VenueBackground'
import { venueBackgrounds as versions } from './venueBackgrounds'

export function HomeBackgroundPreview({ light, onToggleTheme }: { light: boolean; onToggleTheme: () => void }) {
  const [params, setParams] = useSearchParams()
  const version = versions.find(item => item.id === params.get('bg'))
  const [paused, setPaused] = useState(false)
  const [artOnly, setArtOnly] = useState(false)
  const [strength, setStrength] = useState(1)
  const [scrollEnabled, setScrollEnabled] = useState(true)
  const [glowEnabled, setGlowEnabled] = useState(true)
  useEffect(() => {
    if (!version || !artOnly) return
    document.documentElement.dataset.venueArtOnly = 'true'
    return () => { delete document.documentElement.dataset.venueArtOnly }
  }, [version, artOnly])
  if (!version) return null
  return (
    <>
      <VenueBackground key={version.id} backgroundId={version.id} light={light} paused={paused} strength={strength} scrollEnabled={scrollEnabled} glowEnabled={glowEnabled} />
      <section className="venue-preview-controls" aria-label="Local homepage background preview">
        <div className="venue-preview-heading"><strong>Local background test</strong><span aria-live="polite">{version.id} · {version.name}</span></div>
        <div className="venue-preview-options" role="group" aria-label="Background composition">
          {versions.map(item => <button key={item.id} type="button" aria-pressed={version.id === item.id} onClick={() => setParams(current => { const next = new URLSearchParams(current); next.set('bg', item.id); return next }, { replace: true, preventScrollReset: true })}>{item.id}<span>{item.name}</span></button>)}
        </div>
        <div className="venue-preview-tools">
          <button type="button" onClick={() => setPaused(value => !value)} aria-pressed={paused}>{paused ? 'Play motion' : 'Pause motion'}</button>
          <button type="button" onClick={() => setScrollEnabled(value => !value)} aria-pressed={scrollEnabled}>{scrollEnabled ? 'Scroll motion on' : 'Scroll motion off'}</button>
          <button type="button" onClick={() => setGlowEnabled(value => !value)} aria-pressed={glowEnabled}>{glowEnabled ? 'Neon handoff on' : 'Neon handoff off'}</button>
          <button type="button" onClick={onToggleTheme}>{light ? 'Dark mode' : 'Light mode'}</button>
          <button type="button" onClick={() => setArtOnly(value => !value)} aria-pressed={artOnly}>{artOnly ? 'Show homepage' : 'Artwork only'}</button>
          <label>Line strength<input aria-label="Line strength" type="range" min="0.4" max="2" step="0.1" value={strength} onChange={event => setStrength(Number(event.target.value))} /><output>{strength.toFixed(1)}×</output></label>
          <button type="button" onClick={() => setParams(current => { const next = new URLSearchParams(current); next.delete('bg'); return next }, { replace: true, preventScrollReset: true })}>Exit test</button>
        </div>
      </section>
    </>
  )
}
