import { useTranslations } from "next-intl"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"

const IssuesPage = () => {
  const t = useTranslations("issues")
  return <DashboardPage title={t("title")}>{null}</DashboardPage>
}

export default IssuesPage
