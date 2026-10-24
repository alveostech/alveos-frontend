import { ReactNode } from "react"
import { Breadcrumb, BreadcrumbItem } from "@/app/_components/breadcrumb/Breadcrumb"

type DashboardPageProps = {
  title: ReactNode
  breadcrumbItems?: BreadcrumbItem[]
  /** Renders between the title and the actions, centred in the leftover header space — e.g. a global SearchBar. */
  headerCenter?: ReactNode
  headerActions?: ReactNode
  /** Renders below the title row, still inside the header — e.g. a tabs nav. Supplies its own top/bottom spacing. */
  headerBottom?: ReactNode
  /** Fixes the page to the viewport's height, so the content scrolls inside itself (e.g. a board's columns) instead of the page. */
  fillViewport?: boolean
  children: ReactNode
}

export const DashboardPage = ({
  title,
  breadcrumbItems,
  headerCenter,
  headerActions,
  headerBottom,
  fillViewport = false,
  children,
}: DashboardPageProps) => {
  return (
    <div className={`flex min-w-0 flex-1 flex-col bg-zinc-50 font-sans dark:bg-black ${fillViewport ? "h-dvh" : ""}`}>
      <header
        className={`border-b border-black/8 px-6 pt-3 dark:border-white/[.145] ${
          headerBottom ? "" : "pb-3"
        }`}
      >
        <div className="mb-0.5 h-4">
          {breadcrumbItems && <Breadcrumb items={breadcrumbItems} />}
        </div>
        {/* Always reserves the header controls' height (h-8), so the title sits in the same spot on every page. */}
        <div className="flex min-h-8 items-center justify-between gap-4">
          <h1 className="text-base font-semibold tracking-tight text-black dark:text-zinc-50">
            {title}
          </h1>
          {headerCenter && (
            <div className="flex flex-1 justify-center">
              <div className="w-full max-w-2xl">{headerCenter}</div>
            </div>
          )}
          {headerActions && <div className="flex items-center gap-2">{headerActions}</div>}
        </div>
        {headerBottom}
      </header>

      {/* A flex column, so content that asks for `flex-1` fills the page height. */}
      <main className={`flex flex-1 flex-col p-8 ${fillViewport ? "min-h-0" : ""}`}>{children}</main>
    </div>
  )
}
