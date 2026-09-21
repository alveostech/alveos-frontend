import { ReactNode } from "react"
import { Breadcrumb, BreadcrumbItem } from "@/app/_components/breadcrumb/Breadcrumb"

type DashboardPageProps = {
  title: ReactNode
  breadcrumbItems?: BreadcrumbItem[]
  headerActions?: ReactNode
  /** Renders below the title row, still inside the header — e.g. a tabs nav. Supplies its own top/bottom spacing. */
  headerBottom?: ReactNode
  children: ReactNode
}

export const DashboardPage = ({
  title,
  breadcrumbItems,
  headerActions,
  headerBottom,
  children,
}: DashboardPageProps) => {
  return (
    <div className="flex flex-1 flex-col bg-zinc-50 font-sans dark:bg-black">
      <header
        className={`border-b border-black/8 px-6 pt-3 dark:border-white/[.145] ${
          headerBottom ? "" : "pb-3"
        }`}
      >
        <div className="mb-0.5 h-4">
          {breadcrumbItems && <Breadcrumb items={breadcrumbItems} />}
        </div>
        <div className="flex min-h-7 items-center justify-between">
          <h1 className="text-base font-semibold tracking-tight text-black dark:text-zinc-50">
            {title}
          </h1>
          {headerActions && <div className="flex items-center gap-2">{headerActions}</div>}
        </div>
        {headerBottom}
      </header>

      <main className="flex-1 p-8">{children}</main>
    </div>
  )
}
