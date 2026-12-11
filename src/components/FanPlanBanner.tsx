import { ArrowUpRight, BellRing } from 'lucide-react'
import { LinkButton } from './ui'
import { useState } from 'react'

export function FanPlanBanner({ title = 'Follow the game. Leave the timekeeping to Silbo.' }: { title?: string }) {
  const [yearly, setYearly] = useState(true)
  return <aside className="fan-banner" aria-label="Silbo Fan subscription">
    <BellRing size={23} className="shrink-0 text-primary" aria-hidden="true" />
    <div className="min-w-0 flex-1"><p className="board-label text-primary">Silbo Fan · Built in Canada</p><h2 className="mt-1 font-display text-xl text-ink">{title}</h2><p className="mt-1 text-sm text-ink/70">Email and push reminders. Live calendar sync.</p><div className="mt-3 flex flex-wrap items-center gap-2 text-sm" role="group" aria-label="Fan billing frequency"><button type="button" aria-pressed={yearly} onClick={() => setYearly(true)} className={`rounded-md border px-3 py-2 ${yearly ? 'border-primary bg-primary/10 text-primary' : 'border-primary/20 text-ink/70'}`}>Yearly · US$25 <span className="text-xs">Save US$35</span></button><button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)} className={`rounded-md border px-3 py-2 ${!yearly ? 'border-primary bg-primary/10 text-primary' : 'border-primary/20 text-ink/70'}`}>Monthly · US$5</button></div></div>
    <LinkButton to={`/pricing?interval=${yearly ? 'year' : 'month'}`}>Choose your plan <ArrowUpRight size={16} aria-hidden="true" /></LinkButton>
  </aside>
}
