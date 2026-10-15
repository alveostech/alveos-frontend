import type { ReactNode } from "react"
import { Sparkle } from "lucide-react"

/** `md` matches a row of 32px chips; `sm` sits next to a card's title. */
export type AiBadgeSize = "md" | "sm"

const SIZE_CLASSES: Record<AiBadgeSize, string> = {
  md: "h-8 gap-1.5 px-3 text-xs",
  sm: "h-5 gap-1 px-2 text-[11px]",
}

/** A teal pill with a sparkle: something the AI assistant did or takes part in. Always light. */
export const AiBadge = ({ size = "md", children }: { size?: AiBadgeSize, children: ReactNode }) => (
  <span className={`inline-flex shrink-0 items-center rounded-full bg-[#E6F4F2] font-semibold text-[#0B6670] ${SIZE_CLASSES[size]}`}>
    <Sparkle aria-hidden className={size === "sm" ? "size-2.5" : "size-3"} strokeWidth={2} />
    {children}
  </span>
)
