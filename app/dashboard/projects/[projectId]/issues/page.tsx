"use client"

import { useTranslations } from "next-intl"
import { UrlIssueDrawer } from "@/app/_components/issue-detail/UrlIssueDrawer"
import { IssueWorkspace } from "@/app/_components/issue-workspace/IssueWorkspace"
import { MultiDepartmentBoard } from "@/app/_components/multi-department-issues/MultiDepartmentBoard"
import { MultiDepartmentList } from "@/app/_components/multi-department-issues/MultiDepartmentList"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Toast, useToast } from "@/app/_components/toast/Toast"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { useProjectIssuesQueryState } from "@/app/_hooks/use-project-issues-query-state"
import type { IssueGrouping } from "@/app/_lib/issues/types"
import { toIssueChipApiFilters, useIssueChipFilters } from "@/app/_lib/issues/use-issue-chip-filters"
import { useProjectIssues } from "@/app/_lib/issues/use-project-issues"
import { useProject } from "../project-context"

// A project's issues: the department view, scoped to the project. Moves are saved.
const ProjectIssuesPage = () => {
  const t = useTranslations("project.issues")
  const tDepartment = useTranslations("department.issues")
  const { project } = useProject()
  const [{ layout, group, ...chips }, setQueryState] = useProjectIssuesQueryState()
  const { data, departmentOptions, loading, error, moveIssue } = useProjectIssues(project, toIssueChipApiFilters(chips))
  // The chips' options come with the project's departments: members from elsewhere can't list a department's own.
  const { filters } = useIssueChipFilters(chips, setQueryState, project.departments, { perDepartment: true, departmentOptions })
  const { toast, show: showToast, dismiss: dismissToast } = useToast()
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const { openIssue } = useIssueDrawerQueryState()
  const single = project.departments.length <= 1

  const move = (issueId: number, statusId: number, reopenReason?: string) => {
    void moveIssue(issueId, statusId, reopenReason).then((ok) => {
      if (!ok) {
        showToast(tDepartment("moveError"))
      }
    })
  }

  return (
    <IssueWorkspace
      id="project-issues"
      layout={layout}
      onLayoutChange={(nextLayout) => setQueryState({ layout: nextLayout })}
      layoutExtra={
        // Issues from several departments have no shared statuses: pick how to group them.
        !single && (
          <SegmentedControl<IssueGrouping>
            label={t("groupLabel")}
            value={group}
            onChange={(nextGroup) => setQueryState({ group: nextGroup })}
            items={[
              { value: "kind", label: t("groups.kind") },
              { value: "department", label: t("groups.department") },
            ]}
          />
        )
      }
      filters={filters}
      canAddFilter={false}
      note={single && t("singleDepartmentNote", { department: project.leadDepartment.name })}
    >
      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{tDepartment("loadError")}</p>
      ) : !data ? (
        showLoadingSkeleton && <Skeleton count={4} />
      ) : layout === "board" ? (
        <MultiDepartmentBoard
          data={data}
          label={t("boardLabel", { project: project.name })}
          group={group}
          onOpenIssue={openIssue}
          firstIsLead
          showProject={false}
          onMoveIssue={move}
        />
      ) : (
        <MultiDepartmentList
          id="project-issues-table"
          data={data}
          label={t("listLabel", { project: project.name })}
          group={group}
          onOpenIssue={openIssue}
          showProject={false}
        />
      )}
      <Toast toast={toast} onDismiss={dismissToast} />
      <UrlIssueDrawer />
    </IssueWorkspace>
  )
}

export default ProjectIssuesPage
