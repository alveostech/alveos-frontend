import { useTranslations } from "next-intl"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"

const BillingPage = () => {
  const t = useTranslations()

  return (
    <DashboardPage title={t("billing.title")}>
      <div className="flex flex-1 items-center justify-center">
        <p className="text-sm text-zinc-500">{t("common.nothingHereYet")}</p>
      </div>
    </DashboardPage>
  )
}

export default BillingPage
