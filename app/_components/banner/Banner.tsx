import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

/** `attention` asks for an action, e.g. issues waiting for triage. */
export type BannerTone = "attention"

const TONE_CLASSES: Record<BannerTone, string> = {
  attention:
    "border-orange-200 bg-orange-50 text-orange-900 dark:border-orange-900/60 dark:bg-orange-950/30 dark:text-orange-200",
}

type BannerProps = {
  icon: LucideIcon
  children: ReactNode
  /** A button on the right, e.g. "Review". */
  action?: ReactNode
  tone?: BannerTone
}

/**
 * A full-width notice above a page's content that asks for something, with
 * an optional action. Unlike `Callout`, it holds a button and stays put.
 */
export const Banner = ({ icon: Icon, children, action, tone = "attention" }: BannerProps) => (
  <div
    role="status"
    className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3.5 py-2.5 text-sm ${TONE_CLASSES[tone]}`}
  >
    <Icon aria-hidden className="size-4 shrink-0" />
    <span className="min-w-56 flex-1">{children}</span>
    {action}
  </div>
)
