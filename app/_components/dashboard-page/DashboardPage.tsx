import { ReactNode } from "react"
import { Breadcrumb, BreadcrumbItem } from "@/app/_components/breadcrumb/Breadcrumb"
import { SuspendedOrganizationBanner } from "@/app/_components/suspended-organization-banner/SuspendedOrganizationBanner"

type DashboardPageProps = {
  title: ReactNode
  /** Sizes the breadcrumb's first crumb as a page title, e.g. the area the page belongs to. */
  breadcrumbLeadAsTitle?: boolean
  /** Keeps the title for screen readers only, e.g. when a title-sized crumb already names the page. */
  hideTitle?: boolean
  breadcrumbItems?: BreadcrumbItem[]
  /** Renders right after the title, on its row — e.g. pill tabs. At most h-8, like the header controls. */
  titleAside?: ReactNode
  /** Sits `titleAside` on the title's baseline instead of centring it, e.g. a line of text next to a large title. */
  titleAsideOnBaseline?: boolean
  /** Renders between the title and the actions, centred in the leftover header space — e.g. a global SearchBar. */
  headerCenter?: ReactNode
  headerActions?: ReactNode
  /** Renders below the title row, still inside the header — e.g. a tabs nav. Supplies its own top/bottom spacing. */
  headerBottom?: ReactNode
  /**
   * Draws the rule under the header. Off where the content sits right on the page ground, e.g. the home's cards:
   * the content then starts closer to the header, since there is no rule to keep clear of, and on the title's left edge.
   */
  headerDivider?: boolean
  /** Fixes the page to the viewport's height, so the content scrolls inside itself (e.g. a board's columns) instead of the page. */
  fillViewport?: boolean
  /**
   * Opt-in, for a page with no breadcrumb whose `titleAside` is taller than one line (e.g. a heading over a sentence):
   * drops the empty breadcrumb row, puts the actions on the aside's last line, and starts the content closer to the
   * header. The title then no longer sits in the same spot as on the other pages; leave it off everywhere else.
   */
  compact?: boolean
  children: ReactNode
}

export const DashboardPage = ({
  title,
  breadcrumbLeadAsTitle = false,
  hideTitle = false,
  breadcrumbItems,
  titleAside,
  titleAsideOnBaseline = false,
  headerCenter,
  headerActions,
  headerBottom,
  headerDivider = true,
  fillViewport = false,
  compact = false,
  children,
}: DashboardPageProps) => {
  return (
    // In light, the page lies on globals.css's cream ground (`[data-dashboard-page]`); dark keeps bg-black.
    <div
      data-dashboard-page
      className={`flex min-w-0 flex-1 flex-col bg-zinc-50 font-sans dark:bg-black ${fillViewport ? "h-dvh" : ""}`}
    >
      <header
        className={`px-6 pt-3 ${headerDivider ? "border-b border-black/8 dark:border-line" : ""} ${
          headerBottom ? "" : "pb-3"
        }`}
      >
        {/* Reserved even when empty, so titles line up across pages; a compact page with no breadcrumb drops it. */}
        {!(compact && !breadcrumbItems) && (
          <div className="mb-0.5 h-4">
            {breadcrumbItems && <Breadcrumb items={breadcrumbItems} leadAsTitle={breadcrumbLeadAsTitle} />}
          </div>
        )}
        {/* Always reserves the header controls' height (h-8), so the title sits in the same spot on every page. */}
        <div className={`flex min-h-8 justify-between gap-4 ${titleAsideOnBaseline ? "items-baseline" : "items-center"}`}>
          <h1 className={hideTitle ? "sr-only" : "text-page-title font-medium tracking-[-0.02em] text-black dark:text-zinc-50"}>
            {title}
          </h1>
          {/* mr-auto keeps it next to the title when there are no actions to push against. */}
          {titleAside && <div className="mr-auto flex min-w-0 items-center">{titleAside}</div>}
          {headerCenter && (
            <div className="flex flex-1 justify-center self-center">
              <div className="w-full max-w-2xl">{headerCenter}</div>
            </div>
          )}
          {/* ml-auto keeps the actions on the right when the title is hidden. */}
          {headerActions && <div className={`ml-auto flex items-center gap-2 ${compact ? "self-end" : "self-center"}`}>{headerActions}</div>}
        </div>
        {headerBottom}
      </header>

      {/*
        A flex column, so content that asks for `flex-1` fills the page height. Filling the viewport, it stops
        0.5rem short of the bottom: level with the sidebar card's bottom edge (its `m-2`). Its side padding is the
        header's (px-6), so the title and the content start on the same line.
      */}
      <main
        className={`flex flex-1 flex-col px-6 ${headerDivider ? (compact ? "pt-7" : "pt-8") : "pt-3"} ${
          fillViewport ? "min-h-0 pb-2" : "pb-8"
        }`}
      >
        <SuspendedOrganizationBanner />
        {children}
      </main>
    </div>
  )
}
