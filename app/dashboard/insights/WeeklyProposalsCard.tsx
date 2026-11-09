import { ArrowUpRight, Sparkle } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DashboardCard } from "@/app/_components/dashboard-card/DashboardCard"
import { LegendDot } from "@/app/_components/legend-dot/LegendDot"
import { SemiGauge } from "@/app/_components/semi-gauge/SemiGauge"
import { WEEKLY_PROPOSALS } from "./overview-cards-data"

type WeeklyProposalsCardProps = {
  className?: string
  /** The selected tickets AI helped with, and how many were selected: a closing line under the legend. */
  assisted?: { count: number; total: number }
}

export const WeeklyProposalsCard = ({ className, assisted }: WeeklyProposalsCardProps) => {
  const t = useTranslations("insights.weeklyProposals")
  const tCard = useTranslations("insights.card")
  const format = useFormatter()
  const { accepted, edited, rejected, sources } = WEEKLY_PROPOSALS

  const segments = [
    { key: "accepted", value: accepted, strokeClass: "stroke-[#a88a00] dark:stroke-[#f6e04a]", dot: "bg-[#a88a00] dark:bg-[#f6e04a]", label: t("accepted", { count: accepted }) },
    { key: "edited", value: edited, strokeClass: "stroke-[#7c86e0] dark:stroke-[#c9cdf6]", dot: "bg-[#7c86e0] dark:bg-[#c9cdf6]", label: t("edited", { count: edited }) },
    { key: "rejected", value: rejected, strokeClass: "stroke-[#8a8a93] dark:stroke-surface-3", dot: "bg-[#8a8a93] dark:bg-surface-3", label: t("rejected", { count: rejected }) },
  ]

  return (
    <DashboardCard
      className={className}
      title={t("title")}
      icon={<Sparkle size={18} strokeWidth={1.8} />}
      action={<Button variant="outline" size="md" square pill icon={ArrowUpRight} aria-label={tCard("open")} />}
    >
      <SemiGauge segments={segments} width={170} ariaLabel={t("chartLabel", { accepted, edited, rejected })}>
        <span className="text-[22px] font-medium tracking-[-0.02em] text-fg dark:text-[#ececec]">
          {t("proposals", { count: accepted + edited + rejected })}
        </span>
        <span className="text-xs text-fg-muted">{t("fromSources", { count: sources })}</span>
      </SemiGauge>
      <div className="flex flex-wrap justify-center gap-4 text-xs text-fg-muted">
        {segments.map((segment) => (
          <LegendDot key={segment.key} colorClass={segment.dot}>
            {segment.label}
          </LegendDot>
        ))}
      </div>
      {assisted && assisted.total > 0 && (
        <p className="border-t border-line dark:border-[#2a2a2e] pt-3 text-xs leading-relaxed text-fg-muted">
          {t.rich("assisted", {
            count: assisted.count,
            percent: format.number(assisted.count / assisted.total, { style: "percent", maximumFractionDigits: 0 }),
            b: (chunks) => <strong className="font-medium text-fg dark:text-[#ececec]">{chunks}</strong>,
          })}
        </p>
      )}
    </DashboardCard>
  )
}
