"use client"

import type { ReactNode } from "react"
import { useFormatter, useTranslations } from "next-intl"
import type { Consequence } from "@/app/_components/consequence-card/ConsequenceCard"
import { useSession } from "@/app/_providers/session-provider"
import type { ProjectSummary } from "./types"
import { useProjectOverview } from "./use-project-overview"

const strong = (chunks: ReactNode) => <strong className="font-semibold text-black dark:text-zinc-50">{chunks}</strong>

/** After how many days the active organization deletes archived projects; null: never, until an org admin deletes them. */
export const useArchivedProjectsRetention = () => {
  const { memberships, activeOrganizationId } = useSession()
  return memberships.find((membership) => membership.organizationId === activeOrganizationId)?.organization.archivedProjectsRetentionDays ?? null
}

/**
 * What archiving `project` does, line by line: its tickets go back to their departments (how many, per department),
 * the open ones leave the project, the members of other departments lose access, and how long it can be restored.
 * The same wherever it's archived from: its settings, or a project card's menu.
 */
export const useProjectArchiveConsequences = (project: ProjectSummary): Consequence[] => {
  const t = useTranslations("project.settings.archive")
  const format = useFormatter()
  const retentionDays = useArchivedProjectsRetention()
  // per-department issue counts, as the Overview shows them
  const { data: overview } = useProjectOverview(project)
  const total = project.issueCounts.OPEN + project.issueCounts.WAITING + project.issueCounts.DONE
  const open = project.issueCounts.OPEN + project.issueCounts.WAITING
  const others = project.departments.filter(({ id }) => id !== project.leadDepartment.id)

  return [
    {
      id: "issues",
      tone: "kept",
      content: t.rich("impact.issues", {
        count: total,
        split: format.list(
          (overview?.progress ?? []).map(({ department, counts }) =>
            t("impact.departmentCount", { count: counts.OPEN + counts.WAITING + counts.DONE, department: department.name })),
          { type: "unit" },
        ),
        strong,
      }),
    },
    ...(open > 0 ? [{ id: "open", tone: "lost" as const, content: t.rich("impact.open", { count: open, strong }) }] : []),
    {
      id: "members",
      tone: "lost",
      content: others.length
        ? t("impact.membersOthers", { departments: format.list(others.map(({ name }) => name)) })
        : t("impact.members"),
    },
    { id: "restore", tone: "kept", content: retentionDays === null ? t("impact.restoreNever") : t("impact.restore", { days: retentionDays }) },
  ]
}
