import { CircleAlert } from "lucide-react"
import { useTranslations } from "next-intl"
import { StatCard } from "@/app/_components/stat-card/StatCard"

const mono = (chunks: React.ReactNode) => <span className="font-mono">{chunks}</span>

// Mock figures — the API exposes no ticket/SLA endpoints yet, so these are
// hardcoded placeholders. Replace each card's value/footnote with real data
// once those endpoints exist.
export const HomeStats = () => {
  const t = useTranslations("home.stats")

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label={t("assignedToMe")} value={15} delta="+3" footnote={t("vsYesterday")} />

      <StatCard
        label={t("awaitingReply")}
        value={3}
        footnote={t.rich("oldestWaiting", { duration: "2d 04h", mono })}
      />

      <StatCard
        label={t("slaAtRisk")}
        value={3}
        tone="danger"
        icon={<CircleAlert className="size-3.5 shrink-0" />}
        footnoteTone="danger"
        footnote={t.rich("firstBreachIn", { duration: "23m", mono })}
      />

      <StatCard
        label={t("resolvedToday")}
        value={9}
        delta="+2"
        footnote={t("vsShiftAverage")}
      />
    </div>
  )
}
