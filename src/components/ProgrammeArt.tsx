import { getSport } from '../domain/sports'

export function ProgrammeArt({ sportKey, eager = false }: { sportKey: string; eager?: boolean }) {
  const key = getSport(sportKey)?.key ?? 'custom'
  return <span className="programme-art" aria-hidden="true">
    <img src={`/assets/programme/${key}.webp`} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" />
  </span>
}

const colours = ['#79c7a1', '#ef906e', '#86c9e5', '#c9b4e9']

function Orbits({ front, active }: { front: boolean; active: number }) {
  return colours.map((colour, index) => {
    const selected = index === active % colours.length
    return <g key={colour} transform={`rotate(${12 - index * 15})`} stroke={colour}>
      <path d={`M -278 0 A 278 69 0 0 ${front ? 0 : 1} 278 0`} fill="none"
        strokeWidth={selected ? 2 : 1} opacity={selected ? 1 : 0.55} />
      {front && <circle cx={index % 2 ? 205 : -205} cy={69 * Math.sqrt(1 - (205 / 278) ** 2)}
        r={selected ? 6 : 3} fill={colour} />}
    </g>
  })
}

export function ProgrammeGlobe({ active }: { active: number }) {
  return <svg className="programme-globe" aria-hidden="true" viewBox="-300 -200 600 350">
    <defs>
      <radialGradient id="programme-earth" cx="35%" cy="24%" r="77%">
        <stop stopColor="#387860" /><stop offset="1" stopColor="#103b36" />
      </radialGradient>
    </defs>
    <Orbits front={false} active={active} />
    <g transform="rotate(-16)" stroke="#bce3cd" strokeOpacity=".34" fill="none">
      <circle r="186" fill="url(#programme-earth)" />
      {Array.from({ length: 9 }, (_, i) =>
        <ellipse key={i} rx={186 * Math.sin((i + 1) * Math.PI / 20)} ry="186" />)}
      {Array.from({ length: 17 }, (_, i) => {
        const latitude = (i - 8) * Math.PI / 18
        const x = 186 * Math.cos(latitude)
        const y = 186 * Math.sin(latitude)
        return <path key={i} d={`M ${-x} ${y} Q 0 ${y + x * x / 800} ${x} ${y}`} />
      })}
    </g>
    <Orbits front active={active} />
  </svg>
}
