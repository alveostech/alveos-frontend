import type { ReactNode } from "react"

export const ReportCard = ({
  title,
  description,
  action,
  children,
}: {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
}) => (
  <section className="min-w-0 rounded-lg border border-black/8 bg-white dark:border-white/[.145] dark:bg-white/[.03]">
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
