"use client"

import { useEffect } from "react"
import { TriangleAlert } from "lucide-react"
import { useTranslations } from "next-intl"
import { ErrorScreen } from "@/app/_components/error-screen/ErrorScreen"

type ErrorPageProps = {
  error: Error & { digest?: string }
  retry: () => void
}

/** A page outside the dashboard (login, sign-up, a public form…) that broke while rendering. */
const ErrorPage = ({ error, retry }: ErrorPageProps) => {
  const t = useTranslations("errorScreen")

  useEffect(() => {
    console.error(error)
  }, [error])

  return <ErrorScreen standalone icon={TriangleAlert} title={t("errorTitle")} description={t("errorDescription")} onRetry={retry} />
}

export default ErrorPage
