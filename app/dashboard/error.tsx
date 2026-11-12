"use client"

import { useEffect } from "react"
import { TriangleAlert } from "lucide-react"
import { useTranslations } from "next-intl"
import { ErrorScreen } from "@/app/_components/error-screen/ErrorScreen"

type DashboardErrorProps = {
  error: Error & { digest?: string }
  retry: () => void
}

/** A dashboard page that broke while rendering: the sidebar stays, so the rest of the dashboard is one click away. */
const DashboardError = ({ error, retry }: DashboardErrorProps) => {
  const t = useTranslations("errorScreen")

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    // `data-dashboard-page`: in light it lies on the cream ground, like every other page.
    <div data-dashboard-page className="flex min-w-0 flex-1 flex-col bg-zinc-50 font-sans dark:bg-black">
      <ErrorScreen icon={TriangleAlert} title={t("errorTitle")} description={t("errorDescription")} onRetry={retry} />
    </div>
  )
}

export default DashboardError
