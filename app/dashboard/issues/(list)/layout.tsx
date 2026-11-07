"use client"

import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { NewIssueButton } from "@/app/_components/new-issue-modal/NewIssueButton"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { IssuesTabs } from "./_tabs/IssuesTabs"

// Views that scroll inside themselves (a board's columns, a split view's panes) fill the viewport.
const FILL_VIEWPORT_PATHS = ["/dashboard/issues/my-work", "/dashboard/issues/all", "/dashboard/issues/mentions"]

const IssuesLayout = ({ children }: LayoutProps<"/dashboard/issues">) => {
  const t = useTranslations("issues")
  const pathname = usePathname()

  return (
    <DashboardPage
      title={t("title")}
      fillViewport={FILL_VIEWPORT_PATHS.includes(pathname)}
      headerCenter={
        <SearchBar
          id="issues-search"
          size="sm"
          className="mx-auto w-full max-w-md"
          placeholder={t("searchPlaceholder")}
        />
      }
      headerActions={<NewIssueButton variant="accent" />}
      headerBottom={<IssuesTabs />}
    >
      {children}
    </DashboardPage>
  )
}

export default IssuesLayout
