type ProgressMeterProps = {
  value: number
  max: number
  /** On the bar, e.g. "21 of 23 on time" — also its accessible name. */
  label: string
}

/** A tall striped bar with its figure on a pill near the end. Dark-only for now. */
export const ProgressMeter = ({ value, max, label }: ProgressMeterProps) => {
  const share = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0

  return (
    <div
      role="meter"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label={label}
      className="relative h-16 overflow-hidden rounded-2xl bg-[#232327]"
    >
      <div
        className="h-full rounded-2xl bg-[repeating-linear-gradient(90deg,#f6e04a_0_3px,#f3df3c_3px_6px)]"
        style={{ width: `${share * 100}%` }}
      />
      <span
        aria-hidden
        className="absolute top-1/2 right-[12%] -translate-y-1/2 rounded-full bg-[#232327] px-3 py-1.5 text-[13px] font-medium whitespace-nowrap text-[#e4e4e7]"
      >
        {label}
      </span>
    </div>
  )
}
