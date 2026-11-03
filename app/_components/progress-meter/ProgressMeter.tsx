type ProgressMeterProps = {
  value: number
  max: number
  /** The accessible name, e.g. "21 of 23 on time"; the bar shows no text. */
  label: string
}

/** A thin bar: what's done in neutral grey, only what falls short of `max` in red. Dark-only for now. */
export const ProgressMeter = ({ value, max, label }: ProgressMeterProps) => {
  const done = Math.min(Math.max(value, 0), max)
  const missing = max - done

  return (
    <div
      role="meter"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={done}
      aria-label={label}
      className="flex h-1.5 gap-0.5"
    >
      {/* flex-grow keeps both parts true to their share, with the seam between them */}
      {done > 0 && <div className="rounded-full bg-[#a1a1aa]" style={{ flexGrow: done }} />}
      {missing > 0 && <div className="rounded-full bg-[#fca5a5]" style={{ flexGrow: missing }} />}
    </div>
  )
}
