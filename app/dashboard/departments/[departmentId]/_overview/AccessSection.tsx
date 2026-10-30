import { Lock } from "lucide-react"
import { useTranslations } from "next-intl"
import { SideSection } from "./SideSection"

/** Who sees the department's issues. */
export const AccessSection = ({ departmentName }: { departmentName: string }) => {
  const t = useTranslations("department.overview.access")
  return (
    <SideSection title={t("title")} icon={<Lock aria-hidden className="size-3.5 text-zinc-500 dark:text-zinc-400" />}>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("body", { department: departmentName })}</p>
    </SideSection>
  )
}
