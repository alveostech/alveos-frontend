import { Check } from "lucide-react"

type StepsIndicatorProps = {
  /** Already translated, in order. */
  steps: string[]
  /** The step the person is on: the ones before it show as done. */
  current: number
  "aria-label"?: string
  className?: string
}

/** Where the person is in a flow of a few steps: numbered, the done ones ticked, joined by a line. */
export const StepsIndicator = ({ steps, current, "aria-label": ariaLabel, className = "" }: StepsIndicatorProps) => (
  <ol aria-label={ariaLabel} className={`flex items-center gap-2 text-[12.5px] ${className}`}>
    {steps.map((step, index) => {
      const done = index < current
      const active = index === current
      return (
        <li key={step} aria-current={active ? "step" : undefined} className="flex items-center gap-2">
          {index > 0 && <span aria-hidden className={`h-px w-6 ${done || active ? "bg-accent-line/50" : "bg-line-strong"}`} />}
          <span
            aria-hidden
            className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
              done ? "bg-accent/20 text-accent-fg" : active ? "bg-accent text-black" : "border border-line-strong text-fg-subtle"
            }`}
          >
            {done ? <Check size={12} strokeWidth={3} /> : index + 1}
          </span>
          <span className={active ? "font-medium text-fg" : done ? "text-fg-soft" : "text-fg-subtle"}>{step}</span>
        </li>
      )
    })}
  </ol>
)
