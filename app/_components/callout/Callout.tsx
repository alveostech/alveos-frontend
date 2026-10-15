import type { ReactNode } from "react"
import { Info } from "lucide-react"

/** `accent` follows a selection; `warning` flags a consequence, e.g. the customer will see it. */
export type CalloutTone = "accent" | "warning"

type CalloutProps = {
  children: ReactNode
  tone: CalloutTone
}

const TONE_CLASSES: Record<CalloutTone, string> = {
  accent: "bg-[#E6F4F2] text-[#1E4A4D]",
  warning: "bg-[#FFF4E5] text-[#7C3A06]",
}

/** A short note in a tinted box, e.g. what the option picked above means. Announced politely when it changes. */
export const Callout = ({ children, tone }: CalloutProps) => (
  <p aria-live="polite" className={`flex items-start gap-2 rounded-lg px-3 py-2 text-[13px] ${TONE_CLASSES[tone]}`}>
    <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
    <span>{children}</span>
  </p>
)
