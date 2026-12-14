import type { LucideIcon } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'

import silbo from '../assets/silbo.svg?inline'

const TRACE_RATIO = 516 / 642

export type SportGlyphKey =
  | 'soccer'
  | 'basketball'
  | 'football'
  | 'hockey'
  | 'tennis'
  | 'golf'
  | 'motorsport'
  | 'combat'
  | 'track'
  | 'olympic'
  | 'custom'

export function SilboBrandMark({ size = 40 }: { size?: number }) {
  return <img className="silbo-mark" src={silbo} width={size} height={size} alt="" />
}

export function SilboChannelBadge({
  color,
  size = 40,
}: {
  icon: LucideIcon
  color: string
  size?: number
  iconColor?: string
  glyph?: SportGlyphKey | string
}) {
  return (
    <span
      className="silbo-channel-badge silbo-trace-mark relative inline-block"
      style={{ width: size, height: size * TRACE_RATIO, '--silbo-color': color } as CSSProperties}
      aria-hidden="true"
    >
      <span className="silbo-sheen" aria-hidden="true" />
    </span>
  )
}

export function BrandLockup({ children }: { children?: ReactNode }) {
  return <span className="inline-flex items-center gap-3">{children}</span>
}
