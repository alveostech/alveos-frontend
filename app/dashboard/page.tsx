import { useTranslations } from "next-intl"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { HomeGreetingSubtitle } from "./_home/HomeGreeting"
import { HomeGreetingTitle } from "./_home/HomeGreetingTitle"
import { HomeGrid } from "./_home/HomeGrid"
import { HomeHeaderActions } from "./_home/HomeHeaderActions"

const Page = () => {
  const t = useTranslations("home")

  return (
    <DashboardPage
      title={<HomeGreetingTitle />}
      titleAside={<HomeGreetingSubtitle />}
      titleAsideOnBaseline
      headerDivider={false}
      headerActions={
        <>
          <SearchBar id="dashboard-search" size="sm" className="w-56" placeholder={t("searchPlaceholder")} />
          <HomeHeaderActions />
        </>
      }
    >
      <div className="flex flex-1 flex-col">
        <HomeGrid />
      </div>
    </DashboardPage>
  )
}

export default Page
