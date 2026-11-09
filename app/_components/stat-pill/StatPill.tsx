import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

type StatPillProps = {
  icon: LucideIcon
  children: ReactNode
}

/** A small read-only count with an icon, e.g. "2 emails". Dark-only for now. */
export const StatPill = ({ icon: Icon, children }: StatPillProps) => (
  <span className="inline-flex items-center gap-1.5 rounded-full border border-fg/8 dark:border-white/8 bg-surface-2 dark:bg-[#1f1f22] px-[11px] py-1.5 text-[12.5px] whitespace-nowrap text-fg-soft">
    <Icon size={14} strokeWidth={1.8} className="shrink-0" aria-hidden />
    {children}
  </span>
)
