import { useState, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { ActivityFeed } from "@/app/_components/activity-feed/ActivityFeed"
import { Modal } from "@/app/_components/dialog/Modal"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import type { ProjectActivity } from "@/app/_lib/issues/types"

type ActivitySectionProps = {
  activity: ProjectActivity[]
  /** ms since the epoch, for the "time ago" labels. */
  now: number
}

// The card lists the latest events; "Show all activity" opens every one in a modal.
const PREVIEW_COUNT = 4

export const ActivitySection = ({ activity, now }: ActivitySectionProps) => {
  const t = useTranslations("project.activity")
  const [allOpen, setAllOpen] = useState(false)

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

  const items = activity.map((event) => ({ id: event.id, actor: event.actor, at: event.at, content: sentence(event) }))

  return (
    <SectionCard title={t("title")}>
      {activity.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>
      ) : (
        <>
          <ActivityFeed now={now} items={items.slice(0, PREVIEW_COUNT)} />
          {/* A text link, right-aligned under the feed, as "+N more" on "Needs you today". */}
          <button
            type="button"
            onClick={() => setAllOpen(true)}
            className="cursor-pointer self-end text-xs text-zinc-500 hover:text-black hover:underline dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            {t("showAll")}
          </button>
          <Modal open={allOpen} onClose={() => setAllOpen(false)} title={t("title")} size="lg">
            <ActivityFeed now={now} items={items} />
          </Modal>
        </>
      )}
    </SectionCard>
  )
}
