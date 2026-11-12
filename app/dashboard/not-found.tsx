"use client"

import { SearchX } from "lucide-react"
import { useTranslations } from "next-intl"
import { ErrorScreen } from "@/app/_components/error-screen/ErrorScreen"

/** A ticket, project… that doesn't exist, or that the user can't see: the sidebar stays. */
const DashboardNotFound = () => {
  const t = useTranslations("errorScreen")

  return (
    <div data-dashboard-page className="flex min-w-0 flex-1 flex-col bg-zinc-50 font-sans dark:bg-black">
      <ErrorScreen icon={SearchX} title={t("notFoundTitle")} description={t("notFoundDescription")} />
    </div>
  )
}

export default DashboardNotFound
