import { ChartColumn, Maximize2 } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DashboardCard } from "@/app/_components/dashboard-card/DashboardCard"
import { DivergingBarChart } from "@/app/_components/diverging-bar-chart/DivergingBarChart"
import { LegendDot } from "@/app/_components/legend-dot/LegendDot"
import { StatusTag } from "@/app/_components/status-tag/StatusTag"
import { OPENED_VS_SOLVED } from "./overview-cards-data"

// Solving is the good news, so it takes the brand yellow; what comes in stays neutral.
const SOLVED_DOT = "bg-[#f6e04a]"
const OPENED_DOT = "bg-[#8a8a93]"

const DAY_MS = 24 * 60 * 60 * 1000
const LABEL_EVERY_DAYS = 7

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

export const OpenedSolvedCard = ({ className }: { className?: string }) => {
  const t = useTranslations("insights.openedVsSolved")
  const tCard = useTranslations("insights.card")
  const format = useFormatter()
  const { endDate, days, opened, solved } = OPENED_VS_SOLVED
  const openedTotal = sum(opened)
  const solvedTotal = sum(solved)
  const backlogGrowth = openedTotal - solvedTotal

  const tiles = [
    { key: "solved", value: solvedTotal, label: t("solved"), dot: SOLVED_DOT },
    { key: "opened", value: openedTotal, label: t("opened"), dot: OPENED_DOT },
  ]

  const dayLabel = (index: number) =>
    format.dateTime(new Date(new Date(endDate).getTime() - (days - 1 - index) * DAY_MS), {
      day: "numeric",
      month: "short",
    })

  // Counted back from the last day, so the axis always ends on it, in even steps.
  const labels = Array.from({ length: Math.ceil(days / LABEL_EVERY_DAYS) }, (_, i) => {
    const index = days - 1 - i * LABEL_EVERY_DAYS
    return { index, label: dayLabel(index) }
  })

  const details = solved.map((value, index) => (
    <div key={index} className="flex flex-col gap-1">
      <span className="font-medium">{dayLabel(index)}</span>
      <span className="flex justify-between gap-4 text-[#a1a1aa]">
        <LegendDot colorClass={SOLVED_DOT}>{t("solved")}</LegendDot>
        <span className="text-[#e4e4e7] tabular-nums">{format.number(value)}</span>
      </span>
      <span className="flex justify-between gap-4 text-[#a1a1aa]">
        <LegendDot colorClass={OPENED_DOT}>{t("opened")}</LegendDot>
        <span className="text-[#e4e4e7] tabular-nums">{format.number(opened[index])}</span>
      </span>
    </div>
  ))

  return (
    <DashboardCard
      className={className}
      title={t("title")}
      icon={<ChartColumn size={18} strokeWidth={1.8} />}
      action={
        <div className="flex items-center gap-2.5 text-xs font-normal text-[#a1a1aa]">
          <span>{t("period", { days })}</span>
          <Button variant="outline" size="md" square pill icon={Maximize2} aria-label={tCard("expand")} />
        </div>
      }
    >
      <span className="flex gap-3 text-xs text-[#a1a1aa]">
        <LegendDot colorClass={SOLVED_DOT}>{t("legendSolved")}</LegendDot>
        <LegendDot colorClass={OPENED_DOT}>{t("legendOpened")}</LegendDot>
      </span>

      <div className="min-h-32 flex-1">
        <DivergingBarChart
          up={solved}
          down={opened}
          upClass="stroke-[#f6e04a]"
          downClass="stroke-[#8a8a93]"
          labels={labels}
          details={details}
          ariaLabel={t("chartLabel", { days, opened: openedTotal, solved: solvedTotal })}
        />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex gap-2.5">
          {tiles.map((tile) => (
            <div key={tile.key} className="flex flex-1 flex-col gap-1 rounded-2xl bg-[#232327] px-3.5 py-3">
              <span className="text-[20px] font-medium tracking-[-0.02em] text-[#ececec] tabular-nums">
                {format.number(tile.value)}
              </span>
              <span className="text-xs text-[#a1a1aa]">
                <LegendDot colorClass={tile.dot}>{tile.label}</LegendDot>
              </span>
            </div>
          ))}
        </div>

        {backlogGrowth > 0 && (
          <div className="flex items-center gap-2 text-[13px] text-[#d4d4d8]">
            {/* A growing backlog is bad news: a warning tag, not the brand yellow */}
            <StatusTag tone="warning">{t("backlogDelta", { count: backlogGrowth })}</StatusTag>
            <span>{t("backlogGrew", { days })}</span>
          </div>
        )}
      </div>
    </DashboardCard>
  )
}
