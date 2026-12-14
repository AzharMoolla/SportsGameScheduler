/** The two strokes of the add sign settle into a check without changing the button width. */
export function ScheduleMark({ saved }: { saved: boolean }) {
  return (
    <svg className="schedule-mark" data-saved={saved} aria-hidden="true" width="18" height="18"
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round">
      <path d="M4 12h16" />
      <path d="M12 4v16" />
    </svg>
  )
}
