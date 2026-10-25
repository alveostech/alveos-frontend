"use client"

import { useTranslations } from "next-intl"
import { IssueColumnsMenu } from "@/app/_components/issue-columns-menu/IssueColumnsMenu"
import { UrlIssueDrawer } from "@/app/_components/issue-detail/UrlIssueDrawer"
import { IssueWorkspace } from "@/app/_components/issue-workspace/IssueWorkspace"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { useProjectIssuesQueryState, type ProjectIssueGroup } from "@/app/_hooks/use-project-issues-query-state"
import { useProjectIssues } from "@/app/_lib/issues/use-project-issues"
import { useProject } from "../project-context"
import { ProjectBoard } from "./ProjectBoard"
import { ProjectList } from "./ProjectList"

// A project's issues: the department view, scoped to the project. Projects have
// no saved views. The chips and the columns menu have no options yet.
const ProjectIssuesPage = () => {
  const t = useTranslations("project.issues")
  const tFilters = useTranslations("issueFilters")
  const project = useProject()
  const [{ layout, group }, setQueryState] = useProjectIssuesQueryState()
  const { data, loading } = useProjectIssues(project)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const { openIssue } = useIssueDrawerQueryState()
  const single = project.departments.length <= 1

  return (
    <IssueWorkspace
      id="project-issues"
      layout={layout}
      onLayoutChange={(nextLayout) => setQueryState({ layout: nextLayout })}
      layoutExtra={
        // Issues from several departments have no shared statuses: pick how to group them.
        !single && (
          <SegmentedControl<ProjectIssueGroup>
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
      filters={[
        single
          ? { id: "type", label: tFilters("typeAll"), items: [] }
          : { id: "department", label: tFilters("departmentAll"), items: [] },
        { id: "assignee", label: tFilters("assigneeAnyone"), items: [] },
        { id: "priority", label: tFilters("priorityAny"), items: [] },
      ]}
      actions={layout === "board" && <IssueColumnsMenu id="project-issues-columns" />}
      canSaveView={false}
      note={single && t("singleDepartmentNote", { department: project.leadDepartment.name })}
    >
      {!data ? (
        showLoadingSkeleton && <Skeleton count={4} />
      ) : layout === "board" ? (
        <ProjectBoard data={data} projectName={project.name} group={group} onOpenIssue={openIssue} />
      ) : (
        <ProjectList data={data} projectName={project.name} group={group} onOpenIssue={openIssue} />
      )}
      <UrlIssueDrawer />
    </IssueWorkspace>
  )
}

export default ProjectIssuesPage
