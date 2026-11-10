import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

type IntegrationCardProps = {
  /** A product name: not translated. */
  name: string
  description: string
  icon: LucideIcon
  /** Next to the name — e.g. a "Coming soon" chip. */
  badge?: ReactNode
  /** Pinned to the bottom of the card — e.g. a Connect button. */
  action?: ReactNode
}

/** One integration in a catalog grid. */
export const IntegrationCard = ({ name, description, icon: Icon, badge, action }: IntegrationCardProps) => (
  <section data-panel className="flex min-w-0 flex-col gap-3 rounded-lg border border-black/8 bg-white p-4 dark:border-white/[.145] dark:bg-white/[.03]">
    <div className="flex items-start justify-between gap-2">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-black/8 dark:border-white/[.145]">
        <Icon className="size-4.5 text-zinc-600 dark:text-zinc-300" aria-hidden="true" />
      </span>
      {badge}
    </div>
    <div className="flex flex-1 flex-col gap-1">
      <h3 className="text-sm font-semibold text-black dark:text-zinc-50">{name}</h3>
      <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{description}</p>
    </div>
    {action}
  </section>
)
