import { ArrowUpRight, Sparkle } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DashboardCard } from "@/app/_components/dashboard-card/DashboardCard"
import { LegendDot } from "@/app/_components/legend-dot/LegendDot"
import { SemiGauge } from "@/app/_components/semi-gauge/SemiGauge"
import { WEEKLY_PROPOSALS } from "./overview-cards-data"

export const WeeklyProposalsCard = ({ className }: { className?: string }) => {
  const t = useTranslations("insights.weeklyProposals")
  const tCard = useTranslations("insights.card")
  const { accepted, edited, rejected, sources } = WEEKLY_PROPOSALS

  const segments = [
    { key: "accepted", value: accepted, strokeClass: "stroke-[#f6e04a]", dot: "bg-[#f6e04a]", label: t("accepted", { count: accepted }) },
    { key: "edited", value: edited, strokeClass: "stroke-[#c9cdf6]", dot: "bg-[#c9cdf6]", label: t("edited", { count: edited }) },
    { key: "rejected", value: rejected, strokeClass: "stroke-[#3a3a40]", dot: "bg-[#3a3a40]", label: t("rejected", { count: rejected }) },
  ]

  return (
    <DashboardCard
      className={className}
      title={t("title")}
      icon={<Sparkle size={18} strokeWidth={1.8} />}
      action={<Button variant="outline" size="md" square pill icon={ArrowUpRight} aria-label={tCard("open")} />}
    >
      <SemiGauge segments={segments} width={170} ariaLabel={t("chartLabel", { accepted, edited, rejected })}>
        <span className="text-[22px] font-medium tracking-[-0.02em] text-[#ececec]">
          {t("proposals", { count: accepted + edited + rejected })}
        </span>
        <span className="text-xs text-[#a1a1aa]">{t("fromSources", { count: sources })}</span>
      </SemiGauge>
      <div className="flex flex-wrap justify-center gap-4 text-xs text-[#a1a1aa]">
        {segments.map((segment) => (
          <LegendDot key={segment.key} colorClass={segment.dot}>
            {segment.label}
          </LegendDot>
        ))}
      </div>
    </DashboardCard>
  )
}
