import { Eye } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import type { IssueDetail } from "@/app/_lib/issues/types"

type IssueVisibilityNoteProps = {
  issue: IssueDetail
  /** `banner` explains who and links to managing access (the page); `inline` is one short line (the drawer). */
  variant?: "banner" | "inline"
  /** Shows "Manage access" on the banner. */
  onManageAccess?: () => void
}

/** Who outside the issue's home department can see it; nothing when nobody can. */
export const IssueVisibilityNote = ({ issue, variant = "banner", onManageAccess }: IssueVisibilityNoteProps) => {
  const t = useTranslations("issueDetail.visibility")
  const format = useFormatter()
  const { projectMembersOutside, sharedWith } = issue.visibility
  const count = projectMembersOutside + sharedWith.length

  if (count === 0) {
    return null
  }

  const department = issue.department.name

  if (variant === "inline") {
    return (
      <p className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
        <Eye aria-hidden className="size-3.5 shrink-0" />
        {t("inline", { count, department })}
      </p>
    )
  }

  const who = format.list(
    [
      ...(projectMembersOutside > 0 && issue.project
        ? [t("projectMembers", { count: projectMembersOutside, project: issue.project.name })]
        : []),
      ...(sharedWith.length > 0
        ? [t("sharedWith", { count: sharedWith.length, names: format.list(sharedWith.map((person) => person.name)) })]
        : []),
    ],
    { type: "conjunction" },
  )

  return (
    <div
      role="note"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200"
    >
      <Eye aria-hidden className="size-4 shrink-0" />
      <span className="min-w-0 flex-1">
        {t.rich("banner", { count, department, who, b: (chunks) => <b className="font-semibold">{chunks}</b> })}
      </span>
      {onManageAccess && (
        <Button variant="ghost" size="sm" onClick={onManageAccess}>
          {t("manageAccess")}
        </Button>
      )}
    </div>
  )
}
