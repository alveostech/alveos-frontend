import { useTranslations } from "next-intl"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { IssuesTabs } from "./_tabs/IssuesTabs"

const IssuesLayout = ({ children }: LayoutProps<"/dashboard/issues">) => {
  const t = useTranslations("issues")

  return (
    <DashboardPage
      title={t("title")}
      headerCenter={
        <SearchBar
          id="issues-search"
          size="sm"
          className="mx-auto w-full max-w-md"
          placeholder={t("searchPlaceholder")}
        />
      }
      headerBottom={<IssuesTabs />}
    >
      {children}
    </DashboardPage>
  )
}

export default IssuesLayout
