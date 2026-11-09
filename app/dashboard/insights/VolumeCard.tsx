"use client"

import { useState } from "react"
import { useFormatter, useTranslations } from "next-intl"
import { LegendDot } from "@/app/_components/legend-dot/LegendDot"
import { ReportCard } from "@/app/_components/report-card/ReportCard"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import { VolumeChart, VolumeLegend, type VolumeView } from "./VolumeChart"
import type { DayRange, InsightTicket } from "./insights-data"

/**
 * Tickets received and resolved over the selected range, as lines or as bars,
 * with the totals and how much the backlog moved underneath.
 */
export const VolumeCard = ({
  tickets,
  range,
}: {
  tickets: InsightTicket[]
  range: DayRange
}) => {
  const t = useTranslations("insights")
  const format = useFormatter()
  const [view, setView] = useState<VolumeView>("lines")
  const received = tickets.length
  const resolved = tickets.filter((ticket) => ticket.resolved).length

  const totals = [
    { key: "resolved", value: format.number(resolved), label: t("volumeChart.resolved"), dot: "bg-accent dark:bg-[#f6e04a]" },
    { key: "received", value: format.number(received), label: t("volumeChart.received"), dot: "bg-[#8a8a93]" },
    // The tickets of the range still open: the gap between the lines, named as in "At a glance".
    { key: "open", value: format.number(received - resolved), label: t("open"), dot: "bg-[#f59e0b]" },
  ]

  return (
    // The overview's cards share the home's grey.
    <ReportCard
      surface="dashboard"
      title={t("volume")}
      action={
        <div className="flex flex-wrap items-center gap-4">
          <VolumeLegend gap={view === "lines"} />
          <SegmentedControl<VolumeView>
            label={t("volumeChart.view")}
            value={view}
            onChange={setView}
            items={[
              { value: "lines", label: t("volumeChart.lines") },
              { value: "bars", label: t("volumeChart.bars") },
            ]}
          />
        </div>
      }
    >
      <VolumeChart
        tickets={tickets}
        range={range}
        view={view}
        footer={
          <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
            {totals.map((total) => (
              <div
                key={total.key}
                className="flex flex-col gap-1 rounded-xl bg-zinc-50 px-3.5 py-3 dark:bg-white/[.05]"
              >
                <span className="text-xl font-medium tracking-[-0.02em] text-black tabular-nums dark:text-zinc-50">
                  {total.value}
                </span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  <LegendDot colorClass={total.dot}>{total.label}</LegendDot>
                </span>
              </div>
            ))}
          </div>
        }
      />
    </ReportCard>
  )
}
