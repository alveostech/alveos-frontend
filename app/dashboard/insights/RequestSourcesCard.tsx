import { FileText, Mail, Phone } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { LegendDot } from "@/app/_components/legend-dot/LegendDot"
import { ReportCard } from "@/app/_components/report-card/ReportCard"
import { SourceRow } from "@/app/_components/source-row/SourceRow"
import type { channelTotals, RequestChannel } from "./insights-data"

const CHANNEL_ICONS: Record<RequestChannel, LucideIcon> = {
  form: FileText,
  email: Mail,
  calls: Phone,
}

/** How many of the selected tickets came through each channel. */
export const RequestSourcesCard = ({
  sources,
}: {
  sources: ReturnType<typeof channelTotals>
}) => {
  const t = useTranslations("insights.requestSources")
  const format = useFormatter()

  return (
    <ReportCard title={t("title")}>
      {/* Half the page wide, beside the demand: one channel per row. */}
      <div className="flex flex-col">
        {sources.map((source) => {
          const Icon = CHANNEL_ICONS[source.channel]
          return (
            <SourceRow
              key={source.channel}
              icon={<Icon size={17} strokeWidth={1.8} />}
              name={t(`channels.${source.channel}`)}
              detail={source.detail ?? t("uploadedRecordings")}
              count={format.number(source.count)}
              status={
                <LegendDot
                  colorClass={source.live ? "bg-[#22c55e]" : "bg-[#a1a1aa]"}
                >
                  {source.live ? t("live") : t("manual")}
                </LegendDot>
              }
            />
          )
        })}
      </div>
    </ReportCard>
  )
}
