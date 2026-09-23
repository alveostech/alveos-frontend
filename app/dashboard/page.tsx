import { useTranslations } from "next-intl"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { HomeTitle } from "./_home/HomeTitle"
import { HomeWelcome } from "./_home/HomeWelcome"
import { HomeStats } from "./_home/HomeStats"
import { HomeRecentTickets } from "./_home/HomeRecentTickets"
import { HomeUrgentTickets } from "./_home/HomeUrgentTickets"
import { HomeAssistant } from "./_home/HomeAssistant"

const Page = () => {
  const t = useTranslations("home")

  return (
    <DashboardPage
      title={<HomeTitle />}
      headerCenter={
        <SearchBar
          id="dashboard-search"
          size="sm"
          className="mx-auto w-full max-w-md -mt-1"
          placeholder={t("searchPlaceholder")}
        />
      }
    >
      {/* flex-1 so the assistant column can run to the bottom of the page. */}
      <div className="flex flex-1 flex-col gap-4">
        <HomeWelcome />

        <div className="grid gap-4 xl:flex-1 xl:grid-cols-[minmax(0,1fr)_330px]">
          <div className="flex min-w-0 flex-col gap-4">
            <HomeStats />
            <div className="grid items-start gap-4 lg:grid-cols-2">
              <HomeUrgentTickets />
              <HomeRecentTickets />
            </div>
          </div>
          <HomeAssistant />
        </div>
      </div>
    </DashboardPage>
  )
}

export default Page
