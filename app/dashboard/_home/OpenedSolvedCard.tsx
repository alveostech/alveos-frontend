"use client"

import { useId, useState } from "react"
import { Maximize2, PieChart, Sparkle } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DashboardCard } from "@/app/_components/dashboard-card/DashboardCard"
import { DivergingBarChart } from "@/app/_components/diverging-bar-chart/DivergingBarChart"
import { IconCircle } from "@/app/_components/icon-circle/IconCircle"
import { SwitchButton } from "@/app/_components/input/Switch"
import { LegendDot } from "@/app/_components/legend-dot/LegendDot"
import { OPENED_VS_SOLVED } from "./mockData"

const OPENED_DOT = "bg-[#f6e04a]"
const SOLVED_DOT = "bg-[#4b4b52]"

export const OpenedSolvedCard = ({ className }: { className?: string }) => {
  const t = useTranslations("home.openedVsSolved")
  const tCard = useTranslations("home.card")
  const format = useFormatter()
  const [autoDraft, setAutoDraft] = useState(OPENED_VS_SOLVED.autoDraft)
  const labelId = useId()
  const descriptionId = useId()

  const tiles = [
    { key: "opened", value: OPENED_VS_SOLVED.openedTotal, label: t("opened"), dot: OPENED_DOT },
    { key: "solved", value: OPENED_VS_SOLVED.solvedTotal, label: t("solved"), dot: SOLVED_DOT },
  ]

  return (
    <DashboardCard
      className={className}
      title={t("title")}
      icon={<PieChart size={18} strokeWidth={1.8} />}
      action={<Button variant="outline" size="md" square pill icon={Maximize2} aria-label={tCard("expand")} />}
    >
      <div className="flex items-center justify-between gap-3 text-xs text-[#a1a1aa]">
        <span>{t("period", { days: OPENED_VS_SOLVED.days })}</span>
        <span className="flex gap-3">
          <LegendDot colorClass={OPENED_DOT}>{t("legendOpened")}</LegendDot>
          <LegendDot colorClass={SOLVED_DOT}>{t("legendSolved")}</LegendDot>
        </span>
      </div>

      <div className="min-h-32 flex-1">
        <DivergingBarChart
          up={OPENED_VS_SOLVED.opened}
          down={OPENED_VS_SOLVED.solved}
          upClass="stroke-[#f6e04a]"
          downClass="stroke-[#4b4b52]"
          ariaLabel={t("chartLabel", {
            days: OPENED_VS_SOLVED.days,
            opened: OPENED_VS_SOLVED.openedTotal,
            solved: OPENED_VS_SOLVED.solvedTotal,
          })}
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

        <div className="flex items-center gap-3 rounded-2xl bg-[#232327] px-3 py-2.5">
          <IconCircle size="sm">
            <Sparkle size={15} strokeWidth={1.8} />
          </IconCircle>
          <div className="flex min-w-0 flex-1 flex-col text-[13px]">
            <span id={labelId} className="font-medium text-[#e4e4e7]">{t("autoDraft")}</span>
            <span id={descriptionId} className="text-xs text-[#a1a1aa]">{t("autoDraftHint")}</span>
          </div>
          <SwitchButton
            tone="accent"
            checked={autoDraft}
            onChange={setAutoDraft}
            labelledBy={labelId}
            describedBy={descriptionId}
          />
        </div>
      </div>
    </DashboardCard>
  )
}
