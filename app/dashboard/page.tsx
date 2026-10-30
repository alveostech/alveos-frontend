import { useTranslations } from "next-intl"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { HomeGreeting } from "./_home/HomeGreeting"
import { HomeGrid } from "./_home/HomeGrid"
import { HomeHeaderActions } from "./_home/HomeHeaderActions"
import { HomeTitle } from "./_home/HomeTitle"

const Page = () => {
  const t = useTranslations("home")

  return (
    <DashboardPage
      title={<HomeTitle />}
      headerCenter={
        <SearchBar
          id="dashboard-search"
          size="sm"
          className="mx-auto w-full max-w-md"
          placeholder={t("searchPlaceholder")}
        />
      }
      headerActions={<HomeHeaderActions />}
    >
      <div className="flex flex-1 flex-col">
        <HomeGreeting />
        <HomeGrid />
      </div>
    </DashboardPage>
  )
}

export default Page
