import type { ReactNode } from "react"
import { useTranslations } from "next-intl"
import { ActivityFeed } from "@/app/_components/activity-feed/ActivityFeed"
import { Button } from "@/app/_components/button/Button"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import type { ProjectActivity } from "@/app/_lib/issues/types"

type ActivitySectionProps = {
  activity: ProjectActivity[]
  /** ms since the epoch, for the "time ago" labels. */
  now: number
}

// "Show all activity" doesn't open anything yet.
export const ActivitySection = ({ activity, now }: ActivitySectionProps) => {
  const t = useTranslations("project.activity")

  const tags = {
    b: (chunks: ReactNode) => <span className="font-semibold text-black dark:text-zinc-50">{chunks}</span>,
    i: (chunks: ReactNode) => <span className="italic">{chunks}</span>,
  }

  const sentence = (event: ProjectActivity) => {
    switch (event.kind) {
      case "statusChanged":
        return t.rich("statusChanged", { ...tags, actor: event.actor, issue: event.issueTitle, status: event.status })
      case "changesAccepted":
        return t.rich("changesAccepted", { ...tags, actor: event.actor, count: event.count, source: event.sourceTitle })
      case "movedIntoProject":
        return t.rich("movedIntoProject", { ...tags, actor: event.actor, issue: event.issueTitle })
      case "memberAdded":
        return t.rich("memberAdded", { ...tags, actor: event.actor, member: event.member, department: event.department })
    }
  }

  return (
    <SectionCard title={t("title")}>
      {activity.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>
      ) : (
        <>
          <ActivityFeed
            now={now}
            items={activity.map((event) => ({ id: event.id, actor: event.actor, at: event.at, content: sentence(event) }))}
          />
          <div>
            <Button variant="ghost" size="sm">
              {t("showAll")}
            </Button>
          </div>
        </>
      )}
    </SectionCard>
  )
}
