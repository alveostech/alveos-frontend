"use client"

import { Calendar } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"

export const HomeHeaderActions = () => {
  const t = useTranslations("home.greeting")

  return <Button variant="surface" size="sm" square pill icon={Calendar} aria-label={t("calendar")} />
}
