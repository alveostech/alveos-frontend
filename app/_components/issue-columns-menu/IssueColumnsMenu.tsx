import { Columns3 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Menu } from "@/app/_components/menu/Menu"

/** "Columns", to show or hide a board's columns. No options yet: nothing is wired up. */
export const IssueColumnsMenu = ({ id }: { id: string }) => {
  const t = useTranslations("issueFilters")
  return (
    <Menu
      id={id}
      align="end"
      items={[]}
      trigger={{ variant: "secondary", size: "sm", icon: Columns3, children: t("columns") }}
    />
  )
}
