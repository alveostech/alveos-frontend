import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  description: string
  /** What the user can do instead, e.g. `EmptyStateCard`s. */
  children?: ReactNode
  /** Grows to the height it's given (e.g. a `fillViewport` page's content), with its content centred in it. */
  fill?: boolean
}

/** Takes the place of a list or board with nothing in it: says why, and where to go from here. */
export const EmptyState = ({ icon: Icon, title, description, children, fill = false }: EmptyStateProps) => (
  <div
    className={`flex flex-col items-center gap-6 rounded-xl border border-black/8 bg-white px-6 py-10 text-center dark:border-white/[.145] dark:bg-black ${
      fill ? "flex-1 justify-center" : ""
    }`}
  >
    <div className="flex flex-col items-center gap-3">
      <span className="flex size-12 items-center justify-center rounded-xl border border-black/8 bg-black/[.02] dark:border-white/10 dark:bg-white/[.06]">
        <Icon aria-hidden className="size-5 text-emerald-700 dark:text-emerald-400" />
      </span>
      <h2 className="text-base font-semibold text-black dark:text-zinc-50">{title}</h2>
      <p className="max-w-lg text-sm text-balance text-zinc-500 dark:text-zinc-400">{description}</p>
    </div>
    {children && <div className="flex w-full flex-wrap justify-center gap-3">{children}</div>}
  </div>
)

type EmptyStateCardProps = {
  icon: LucideIcon
  title: string
  description: string
  /** The button that does it. */
  action: ReactNode
}

/** One thing to do from an `EmptyState`. */
export const EmptyStateCard = ({ icon: Icon, title, description, action }: EmptyStateCardProps) => (
  <div className="flex w-full flex-col items-start gap-1.5 rounded-xl border border-black/8 p-4 text-left sm:w-72 dark:border-white/[.145]">
    <h3 className="flex items-center gap-2 text-sm font-semibold text-black dark:text-zinc-50">
      <Icon aria-hidden className="size-4 shrink-0" />
      {title}
    </h3>
    <p className="text-sm text-zinc-500 dark:text-zinc-400">{description}</p>
    <div className="mt-auto pt-2">{action}</div>
  </div>
)
