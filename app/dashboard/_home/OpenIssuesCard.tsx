import { AlertCircle, ArrowUpRight } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DashboardCard } from "@/app/_components/dashboard-card/DashboardCard"
import { OPEN_ISSUES } from "./mockData"

export const OpenIssuesCard = ({ className }: { className?: string }) => {
  const t = useTranslations("home.openIssues")
  const tCard = useTranslations("home.card")
  const format = useFormatter()

  return (
    <DashboardCard
      className={className}
      title={t("title")}
      icon={<AlertCircle size={18} strokeWidth={1.8} />}
      action={<Button variant="outline" size="md" square pill icon={ArrowUpRight} aria-label={tCard("open")} />}
    >
      <div className="flex items-baseline gap-2.5">
        <span className="text-[64px] leading-none font-normal tracking-[-0.04em] text-[#ececec] tabular-nums">
          {format.number(OPEN_ISSUES.open)}
        </span>
        <span className="text-[22px] text-[#52525b]">{t("open")}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#a1a1aa]">
        <span>{t("sinceYesterday")}</span>
        <span className="rounded-full bg-[#f6e04a] px-[9px] py-0.5 text-[11.5px] font-medium text-[#18181b]">
          {t("delta", { count: OPEN_ISSUES.sinceYesterday })}
        </span>
        <span>{t("sameCause", { count: OPEN_ISSUES.sameCauseCount, cause: OPEN_ISSUES.sameCause })}</span>
      </div>
    </DashboardCard>
  )
}
