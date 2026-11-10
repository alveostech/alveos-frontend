"use client"

import { useTranslations } from "next-intl"
import { AiPromptsTable } from "@/app/_components/ai-prompts-table/AiPromptsTable"

/** The global system prompts: what every organization gets unless it has its own. */
const StaffPromptsPage = () => {
  const t = useTranslations("staff.prompts")

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-fg-muted">{t("intro")}</p>
      <AiPromptsTable />
    </div>
  )
}

export default StaffPromptsPage
