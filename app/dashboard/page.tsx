import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { HomeTitle } from "./_home/HomeTitle"
import { HomeWelcome } from "./_home/HomeWelcome"
import { HomeStats } from "./_home/HomeStats"
import { HomeQueue } from "./_home/HomeQueue"
import { HomeAssistant } from "./_home/HomeAssistant"

const Page = () => {
  return (
    <DashboardPage
      title={<HomeTitle />}
      headerCenter={
        <SearchBar
          id="dashboard-search"
          size="sm"
          className="mx-auto w-full max-w-md"
          placeholder="Search tickets, customers, contracts, articles…"
        />
      }
    >
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="flex min-w-0 flex-col gap-4">
          <HomeWelcome />
          <HomeStats />
          <HomeQueue />
        </div>
        <div className="xl:sticky xl:top-6">
          <HomeAssistant />
        </div>
      </div>
    </DashboardPage>
  )
}

export default Page
