import { AlertCircle, ArrowUpRight } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DashboardCard } from "@/app/_components/dashboard-card/DashboardCard"
import { StatusTag } from "@/app/_components/status-tag/StatusTag"
import { OPEN_ISSUES } from "./overview-cards-data"

export const OpenIssuesCard = ({ className }: { className?: string }) => {
  const t = useTranslations("insights.openIssues")
  const tCard = useTranslations("insights.card")
  const format = useFormatter()

  return (
    <DashboardCard
      className={className}
      title={t("title")}
      icon={<AlertCircle size={18} strokeWidth={1.8} />}
      action={<Button variant="outline" size="md" square pill icon={ArrowUpRight} aria-label={tCard("open")} />}
    >
      <div className="mt-2 flex items-baseline gap-2.5">
        <span className="text-[52px] leading-none font-normal tracking-[-0.04em] text-[#ececec] tabular-nums">
          {format.number(OPEN_ISSUES.open)}
        </span>
        <span className="text-[18px] text-[#a1a1aa]">{t("open")}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#a1a1aa]">
        <span>{t("sinceYesterday")}</span>
        {/* More open issues is bad news: a warning tag, not the brand yellow */}
        <StatusTag tone="warning">{t("delta", { count: OPEN_ISSUES.sinceYesterday })}</StatusTag>
        <span>{t("sameCause", { count: OPEN_ISSUES.sameCauseCount, cause: OPEN_ISSUES.sameCause })}</span>
      </div>
    </DashboardCard>
  )
}
