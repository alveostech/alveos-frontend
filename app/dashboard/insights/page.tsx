import { useTranslations } from "next-intl"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"

const InsightsPage = () => {
  const t = useTranslations("insights")
  return <DashboardPage title={t("title")}>{null}</DashboardPage>
}

export default InsightsPage
