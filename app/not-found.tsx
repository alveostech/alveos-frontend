"use client"

import { SearchX } from "lucide-react"
import { useTranslations } from "next-intl"
import { ErrorScreen } from "@/app/_components/error-screen/ErrorScreen"

/** An address that matches no page. */
const NotFound = () => {
  const t = useTranslations("errorScreen")

  return <ErrorScreen standalone icon={SearchX} title={t("notFoundTitle")} description={t("notFoundDescription")} />
}

export default NotFound
