import type { ReactNode } from "react"

type LegendDotProps = {
  /** A Tailwind background class, e.g. "bg-accent dark:bg-[#f6e04a]" — the same colour as the series it names. */
  colorClass: string
  children: ReactNode
}

/** An 8px dot followed by what it stands for, for a chart legend or a live/manual state. */
export const LegendDot = ({ colorClass, children }: LegendDotProps) => (
  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
    <span aria-hidden className={`inline-block size-2 shrink-0 rounded-full ${colorClass}`} />
    {children}
  </span>
)
