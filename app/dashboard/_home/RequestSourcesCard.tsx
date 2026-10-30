import { FileText, History, Mail, Phone, Users } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DashboardCard } from "@/app/_components/dashboard-card/DashboardCard"
import { LegendDot } from "@/app/_components/legend-dot/LegendDot"
import { SourceRow } from "@/app/_components/source-row/SourceRow"
import { REQUEST_SOURCES, type RequestChannel } from "./mockData"

const CHANNEL_ICONS: Record<RequestChannel, LucideIcon> = {
  form: FileText,
  email: Mail,
  calls: Phone,
}

export const RequestSourcesCard = ({ className }: { className?: string }) => {
  const t = useTranslations("home.requestSources")
  const tCard = useTranslations("home.card")
  const format = useFormatter()

  return (
    <DashboardCard
      className={className}
      title={t("title")}
      icon={<Users size={18} strokeWidth={1.8} />}
      action={<Button variant="outline" size="md" square pill icon={History} aria-label={tCard("history")} />}
    >
      <div className="-mt-2 flex flex-col">
        {REQUEST_SOURCES.map((source) => {
          const Icon = CHANNEL_ICONS[source.channel]
          return (
            <SourceRow
              key={source.channel}
              icon={<Icon size={17} strokeWidth={1.8} />}
              name={t(`channels.${source.channel}`)}
              detail={source.detail ?? t("uploadedRecordings")}
              count={format.number(source.count)}
              period={t("thisWeek")}
              status={
                <LegendDot colorClass={source.live ? "bg-[#22c55e]" : "bg-[#f6e04a]"}>
                  {source.live ? t("live") : t("manual")}
                </LegendDot>
              }
            />
          )
        })}
      </div>
    </DashboardCard>
  )
}
