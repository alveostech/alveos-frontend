import { useTranslations } from "next-intl"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { HomeTitle } from "./_home/HomeTitle"
import { HomeWelcome } from "./_home/HomeWelcome"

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
    >
      <div className="flex flex-1 flex-col gap-4">
        <HomeWelcome />
      </div>
    </DashboardPage>
  )
}

export default Page
