import { ArrowUpRight, Clock } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { ActionRow } from "@/app/_components/action-row/ActionRow"
import { Button } from "@/app/_components/button/Button"
import { DashboardCard } from "@/app/_components/dashboard-card/DashboardCard"
import { ProgressMeter } from "@/app/_components/progress-meter/ProgressMeter"
import { HomeTagLabel } from "./HomeTagLabel"
import { FIRST_REPLIES } from "./mockData"

export const FirstRepliesCard = ({ className }: { className?: string }) => {
  const t = useTranslations("home.firstReplies")
  const tCard = useTranslations("home.card")
  const format = useFormatter()

  return (
    <DashboardCard
      className={className}
      title={t("title")}
      icon={<Clock size={18} strokeWidth={1.8} />}
      action={<Button variant="outline" size="md" square pill icon={ArrowUpRight} aria-label={tCard("open")} />}
    >
      <div className="flex items-center justify-between text-xs text-[#a1a1aa]">
        <span>{format.number(0)}</span>
        <span>{t("repliesThisWeek", { count: FIRST_REPLIES.total })}</span>
      </div>

      <ProgressMeter
        value={FIRST_REPLIES.onTime}
        max={FIRST_REPLIES.total}
        label={t("onTime", { onTime: FIRST_REPLIES.onTime, total: FIRST_REPLIES.total })}
      />

      <span className="text-xs text-[#a1a1aa]">{t("atRisk")}</span>

      <div className="flex flex-col gap-2">
        {FIRST_REPLIES.atRisk.map((reply) => (
          <ActionRow
            key={reply.id}
            leading={<HomeTagLabel tag={reply.tag} />}
            trailing={
              <span className="text-xs text-[#a1a1aa]">{"draftReady" in reply ? t("draftReady") : reply.assignee}</span>
            }
          >
            {reply.label}
          </ActionRow>
        ))}
      </div>
    </DashboardCard>
  )
}
