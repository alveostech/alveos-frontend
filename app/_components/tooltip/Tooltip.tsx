import type { ReactNode } from "react"

type TooltipProps = {
  /** What it says. Decorative for screen readers: the control inside needs its own `aria-label`. */
  label: string
  /** Which side of the control it opens on. */
  side?: "left" | "right"
  children: ReactNode
}

/**
 * The name of an icon-only control, beside it, on hover or keyboard focus. Only drawn for dark
 * surfaces for now. No ancestor may clip it, and its container must sit above what's beside it.
 */
export const Tooltip = ({ label, side = "right", children }: TooltipProps) => (
  <span className="group/tooltip relative inline-flex">
    {children}
    <span
      aria-hidden
      className={`pointer-events-none absolute top-1/2 z-30 -translate-y-1/2 ${side === "right" ? "left-full ml-[26px]" : "right-full mr-[26px]"} rounded-md border border-line dark:border-[#2a2a30] bg-surface dark:bg-[#1a1a1e] px-2 py-1 text-[12px] whitespace-nowrap text-fg opacity-0 shadow-lg transition-opacity duration-100 group-focus-within/tooltip:opacity-100 group-hover/tooltip:opacity-100 group-hover/tooltip:delay-200`}
    >
      {label}
    </span>
  </span>
)
