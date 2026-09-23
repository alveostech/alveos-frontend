import { CircleAlert } from "lucide-react"
import { StatCard } from "@/app/_components/stat-card/StatCard"

// Mock figures — the API exposes no ticket/SLA endpoints yet, so these are
// hardcoded placeholders. Replace each card's value/footnote with real data
// once those endpoints exist.
export const HomeStats = () => {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Assigned to me" value={15} delta="+3" footnote="vs yesterday" />

      <StatCard
        label="Awaiting reply"
        value={3}
        footnote={
          <>
            oldest waiting <span className="font-mono">2d 04h</span>
          </>
        }
      />

      <StatCard
        label="SLA at risk"
        value={3}
        tone="danger"
        icon={<CircleAlert className="size-3.5 shrink-0" />}
        footnoteTone="danger"
        footnote={
          <>
            first breach in <span className="font-mono">23m</span>
          </>
        }
      />

      <StatCard label="Resolved today" value={9} delta="+2" footnote="vs shift average" />
    </div>
  )
}
