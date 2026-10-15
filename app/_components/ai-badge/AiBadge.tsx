import type { ReactNode } from "react"
import { Sparkle } from "lucide-react"

/** The AI assistant's own accent, so what it does stands apart from the neutral UI. */
export const AI_ACCENT_SOFT = "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
export const AI_ACCENT_TEXT = "text-violet-700 dark:text-violet-300"

/** `md` matches a row of 32px chips; `sm` sits next to a card's title. */
export type AiBadgeSize = "md" | "sm"

const SIZE_CLASSES: Record<AiBadgeSize, string> = {
  md: "h-8 gap-1.5 px-3 text-xs",
  sm: "h-5 gap-1 px-2 text-xs",
}

/** A violet pill with a sparkle: something the AI assistant did or takes part in. */
export const AiBadge = ({ size = "md", children }: { size?: AiBadgeSize, children: ReactNode }) => (
  <span className={`inline-flex shrink-0 items-center rounded-full font-medium ${AI_ACCENT_SOFT} ${SIZE_CLASSES[size]}`}>
    <Sparkle aria-hidden className={size === "sm" ? "size-2.5" : "size-3"} strokeWidth={2} />
    {children}
  </span>
)
