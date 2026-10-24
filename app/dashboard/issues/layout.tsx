import { useTranslations } from "next-intl"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { PageTabs } from "@/app/_components/page-tabs/PageTabs"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { ISSUES_TABS } from "./_tabs/tab-items"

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
      headerBottom={
        <PageTabs
          label={t("tabsLabel")}
          items={ISSUES_TABS.map((tab) => ({ href: tab.href, label: t(`tabs.${tab.labelKey}`) }))}
        />
      }
    >
      {children}
    </DashboardPage>
  )
}

export default IssuesLayout
