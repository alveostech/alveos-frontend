import { ListChecks, Mail, SquareCheckBig, TriangleAlert } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { ActionRow } from "@/app/_components/action-row/ActionRow"
import { Button } from "@/app/_components/button/Button"
import { DashboardCard } from "@/app/_components/dashboard-card/DashboardCard"
import { HomeTagLabel } from "./HomeTagLabel"
import { ASSISTANT, type HomeActionIcon } from "./mockData"

const ACTION_ICONS: Record<HomeActionIcon, LucideIcon> = {
  changes: SquareCheckBig,
  draft: Mail,
  overdue: TriangleAlert,
}

export const NeedsYouCard = ({ className }: { className?: string }) => {
  const t = useTranslations("home.needsYou")

  return (
    <DashboardCard className={className} title={t("title")} icon={<ListChecks size={18} strokeWidth={1.8} />}>
      <p className="text-[14.5px] leading-[1.55] text-[#ececec]">
        {t.rich("summary", {
          calls: ASSISTANT.calls,
          emails: ASSISTANT.emails,
          needs: ASSISTANT.needsYou,
          time: ASSISTANT.deadline,
          strong: (chunks) => <strong className="font-semibold">{chunks}</strong>,
        })}
      </p>

      <div className="flex flex-col gap-2">
        {ASSISTANT.actions.map((action) => {
          const Icon = ACTION_ICONS[action.icon]
          return (
            <ActionRow
              key={action.id}
              leading={<Icon size={17} strokeWidth={1.8} />}
              trailing={<HomeTagLabel tag={action.tag} />}
            >
              {action.label}
            </ActionRow>
          )
        })}
      </div>

      <Button variant="accent" size="lg" pill className="w-full">
        {t("reviewAll")}
      </Button>
    </DashboardCard>
  )
}
