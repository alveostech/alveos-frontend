import { useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Chip } from "@/app/_components/chip/Chip"
import { ISSUE_DRAG_TYPE } from "@/app/_components/issue-board/IssueBoard"
import { IssueTypeBadge } from "@/app/_components/issue-fields/IssueTypeBadge"
import { SlaLabel } from "@/app/_components/issue-fields/SlaLabel"
import type { BoardIssue, IssuePriority } from "@/app/_lib/issues/types"

const PRIORITY_BORDER_CLASSES: Record<IssuePriority, string> = {
  URGENT: "border-l-orange-500",
  HIGH: "border-l-yellow-500 dark:border-l-yellow-400",
  MEDIUM: "border-l-blue-500 dark:border-l-blue-400",
  LOW: "border-l-zinc-500",
}

type IssueCardProps = {
  issue: BoardIssue
  /** ms since the epoch, for the SLA countdown. */
  now: number
  /** Lets the card be dragged onto an `IssueBoard` column. */
  draggable?: boolean
  /** Shows the issue's department and status as chips — for a board whose columns aren't one department's statuses. */
  showContext?: boolean
  /** Only the title (and priority edge), for a dense board such as one row per department. */
  compact?: boolean
  /** Off on a project's own board, where every card would name the same project. */
  showProject?: boolean
  /** Opens the issue (e.g. in a drawer) on a click anywhere on the card; the title is the keyboard's way in. */
  onOpen?: () => void
}

/**
 * An issue on a board: priority as the left edge, title, type, SLA and
 * assignee; checklist progress, sharing and project on a second line when set.
 */
export const IssueCard = ({
  issue,
  now,
  draggable = false,
  showContext = false,
  compact = false,
  showProject = true,
  onOpen,
}: IssueCardProps) => {
  const t = useTranslations("issueCard")
  const tRow = useTranslations("workItemRow")
  const tPriority = useTranslations("issuePriority")
  const project = showProject ? issue.project : null
  const hasDetails = issue.checklist.total > 0 || issue.sharedWith > 0 || issue.sharedWithMe || project !== null
  const title = (
    <>
      {issue.title}
      <span className="sr-only">
        {" "}
        {tPriority("label", {
          priority: tPriority(`values.${issue.priority}`),
        })}
      </span>
    </>
  )

  return (
    <article
      draggable={draggable}
      onDragStart={(event) => {
        event.dataTransfer.setData(ISSUE_DRAG_TYPE, String(issue.id))
        event.dataTransfer.effectAllowed = "move"
      }}
      // No click follows a drag, so dropping a card doesn't open it.
      onClick={onOpen}
      className={`flex flex-col gap-2 rounded-lg border border-l-[3px] border-black/8 bg-white shadow-xs dark:border-white/[.145] dark:bg-zinc-950 ${
        compact ? "px-2.5 py-1.5 text-[13px]" : "px-3 py-2.5 text-sm"
      } ${
        PRIORITY_BORDER_CLASSES[issue.priority]
      } ${draggable ? "cursor-grab active:cursor-grabbing" : onOpen ? "cursor-pointer" : ""}`}
    >
      {onOpen ? (
        // Without its own handler: the click bubbles up to the card's.
        <button
          type="button"
          className="cursor-[inherit] rounded-sm text-left text-black hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:text-zinc-50 dark:focus-visible:outline-zinc-50"
        >
          {title}
        </button>
      ) : (
        <span className="text-black dark:text-zinc-50">{title}</span>
      )}

      {!compact && (
        <div className="flex flex-wrap items-center gap-2">
          {showContext && (
            <>
              <Chip>{issue.department.name}</Chip>
              <Chip>{issue.status.name}</Chip>
            </>
          )}
          <IssueTypeBadge color={issue.type.color}>
            {issue.type.name}
          </IssueTypeBadge>
          {issue.sla && <SlaLabel sla={issue.sla} now={now} />}
          <span className="ml-auto flex">
            {issue.assignee ? (
              <Avatar name={issue.assignee.name} />
            ) : (
              <span
                role="img"
                aria-label={t("unassigned")}
                title={t("unassigned")}
                className="size-5 rounded-full border border-dashed border-zinc-400 dark:border-zinc-500"
              />
            )}
          </span>
        </div>
      )}

      {!compact && hasDetails && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          {issue.checklist.total > 0 && (
            <span>
              {t("checklist", {
                done: issue.checklist.done,
                total: issue.checklist.total,
              })}
            </span>
          )}
          {issue.sharedWith > 0 && (
            <span>{t("shared", { count: issue.sharedWith })}</span>
          )}
          {issue.sharedWithMe && <span>{tRow("sharedWithYou")}</span>}
          {project && <Chip>{project.name}</Chip>}
        </div>
      )}
    </article>
  )
}
