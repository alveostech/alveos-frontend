import type { ReactNode } from "react"

export type ReportCardSurface = "default" | "dashboard"

// `dashboard` takes the home's card grey on dark (`DashboardCard`'s #1a1a1d and #26262a), for a page that mixes the two.
const SURFACE_CLASSES: Record<ReportCardSurface, string> = {
  default: "border-black/8 bg-white dark:border-white/[.145] dark:bg-white/[.03]",
  dashboard: "border-black/8 bg-white dark:border-line dark:bg-surface",
}

export const ReportCard = ({
  title,
  description,
  action,
  surface = "default",
  children,
}: {
  title: string
  description?: string
  action?: ReactNode
  surface?: ReportCardSurface
  children: ReactNode
}) => (
  <section data-panel className={`min-w-0 rounded-lg border ${SURFACE_CLASSES[surface]}`}>
    <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
      <div>
        <h2 className="text-sm font-semibold text-black dark:text-zinc-50">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
    <div className="p-5">{children}</div>
  </section>
)
