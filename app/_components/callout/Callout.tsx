import type { ReactNode } from "react"
import { Info } from "lucide-react"

/** `accent` follows a selection; `warning` flags a consequence, e.g. the customer will see it. */
export type CalloutTone = "accent" | "warning"

type CalloutProps = {
  children: ReactNode
  tone: CalloutTone
}

const TONE_CLASSES: Record<CalloutTone, string> = {
  accent: "border-black/8 bg-zinc-50 text-zinc-600 dark:border-white/[.145] dark:bg-white/5 dark:text-zinc-300",
  warning: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300",
}

/** A short note in a tinted box, e.g. what the option picked above means. Announced politely when it changes. */
export const Callout = ({ children, tone }: CalloutProps) => (
  <p aria-live="polite" className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${TONE_CLASSES[tone]}`}>
    <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
    <span>{children}</span>
  </p>
)
