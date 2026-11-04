"use client"

import { usePathname, useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import type { DepartmentOption } from "@/app/_hooks/use-organization-departments"
import { ALL_ISSUES_VIEW } from "@/app/_hooks/use-issues-view-query-state"
import type { IssueStatusKind } from "@/app/_lib/issues/types"
import { useProjects } from "@/app/_lib/issues/use-projects"
import { useIssueViewsOf } from "@/app/_lib/issues/use-issue-views"
import { departmentOfPinScope, usePinnedViews, type Pin, type PinScope } from "@/app/_providers/pinned-views-provider"
import { savedViewHref, useSavedViews } from "@/app/_providers/saved-views-provider"
import { useSession } from "@/app/_providers/session-provider"
import { ISSUES_TABS } from "../issues/(list)/_tabs/tab-items"
import { useIssueCounts, usePinnedIssues, type IssueCountQuery } from "./use-sidebar-issue-data"
import { useSidebarRefresh } from "./use-sidebar-refresh"

export const ALL_ISSUES_HREF = "/dashboard/issues/all"

// "Open" means not Done, everywhere a pin counts issues.
const NOT_DONE = { field: "statusKind" as const, operator: "IS_NONE_OF" as const, values: ["DONE"] }

const ALL_ISSUES_COUNT = "all-issues"

export type SidebarPinKind = "department" | "project" | "view" | "issue"

export type SidebarPin = {
  /** Unique among the pins. */
  id: string
  /** What undoing the pin needs. */
  scope: PinScope
  viewId: string
  kind: SidebarPinKind
  label: string
  /** A view: what it narrows `label` to, e.g. the department's "Open". */
  detail?: string
  href: string
  active: boolean
  /** A list: how many issues it holds, when known. A single issue has none. */
  count?: number
  /** A single issue: its number, e.g. "SUP-142". */
  reference?: string
  /** A single issue: its status. */
  status?: { name: string, kind: IssueStatusKind }
}

type ResolvedPin = { pin: Omit<SidebarPin, "scope" | "viewId" | "id" | "count">, countQuery?: IssueCountQuery }

/**
 * Everything pinned to the sidebar, resolved to names and links in pin order, and how many open
 * issues there are in all. A pin whose view, project, department or issue no longer exists (or
 * can't be reached) is skipped.
 *
 * @param departments the departments whose issues the user can reach
 */
export const usePinnedSidebarItems = (departments: DepartmentOption[]) => {
  const tIssues = useTranslations("issues.tabs")
  const tDepartment = useTranslations("department.issues")
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { activeOrganizationId } = useSession()
  const { pins } = usePinnedViews()
  const refresh = useSidebarRefresh()
  // Only the departments with a saved view pinned need their views, for the names
  const viewsOf = useIssueViewsOf([
    ...new Set(
      pins.flatMap(({ scope, viewId }) => {
        const departmentId = departmentOfPinScope(scope)
        return departmentId !== null && viewId !== ALL_ISSUES_VIEW ? [departmentId] : []
      }),
    ),
  ])
  // "visible": a project can be pinned from "All I can see" without being in it
  const { projects: visibleProjects } = useProjects("visible")
  const { views: savedViews } = useSavedViews()
  const issues = usePinnedIssues(pins.filter(({ scope }) => scope === "issue").map(({ viewId }) => Number(viewId)), refresh)
  const onAllIssues = pathname === ALL_ISSUES_HREF && !searchParams.has("view")
  // A pinned department or project narrows All issues: that pin is the current entry then, not the whole list.
  const narrowed = searchParams.has("department") || searchParams.has("project")

  const issuesView = (viewId: string): ResolvedPin[] => {
    const tab = ISSUES_TABS.find((candidate) => candidate.id === viewId)
    if (tab) {
      // "My work" and "Mentions and shared" list several things at once: no one number says how many.
      const countQuery: IssueCountQuery | undefined =
        tab.id === "all" ? { source: "organization", filters: [NOT_DONE] }
          : tab.id === "triage" ? { source: "triage" }
            : undefined
      return [{
        pin: { kind: "view", label: tIssues(tab.labelKey), href: tab.href, active: pathname === tab.href && !searchParams.has("view") && !narrowed },
        countQuery,
      }]
    }
    const savedView = savedViews.find((candidate) => candidate.id === viewId)
    return savedView
      ? [{ pin: { kind: "view", label: savedView.name, href: savedViewHref(savedView), active: pathname === savedView.path && searchParams.get("view") === savedView.id } }]
      : []
  }

  const departmentView = (departmentId: number, viewId: string): ResolvedPin[] => {
    const department = departments.find((candidate) => candidate.id === departmentId)
    const savedView = viewsOf[departmentId]?.find((candidate) => candidate.id === viewId)
    const detail = viewId === ALL_ISSUES_VIEW ? tDepartment("allIssues") : savedView?.name
    if (!department || !detail) {
      return []
    }
    const baseHref = `/dashboard/departments/${departmentId}/issues`
    const activeView = pathname === baseHref ? (searchParams.get("view") ?? ALL_ISSUES_VIEW) : null
    return [{
      pin: {
        kind: "view",
        label: department.name,
        detail,
        href: viewId === ALL_ISSUES_VIEW ? baseHref : `${baseHref}?view=${viewId}`,
        active: activeView === viewId,
      },
      countQuery: { source: "department", departmentId, filters: savedView?.filters ?? [NOT_DONE] },
    }]
  }

  const project = (projectId: string): ResolvedPin[] => {
    const found = visibleProjects?.find((candidate) => candidate.id === Number(projectId))
    return found
      ? [{
          pin: {
            kind: "project",
            label: found.name,
            href: `${ALL_ISSUES_HREF}?project=${found.id}`,
            active: onAllIssues && searchParams.get("project") === String(found.id),
          },
          countQuery: { source: "organization", filters: [{ field: "project", operator: "IS_ANY_OF", values: [String(found.id)] }, NOT_DONE] },
        }]
      : []
  }

  const department = (departmentId: string): ResolvedPin[] => {
    const found = departments.find((candidate) => candidate.id === Number(departmentId))
    return found
      ? [{
          pin: {
            kind: "department",
            label: found.name,
            // `open`: the list holds what the count counts
            href: `${ALL_ISSUES_HREF}?department=${found.id}&open=true`,
            active: onAllIssues && searchParams.get("department") === String(found.id),
          },
          countQuery: { source: "organization", filters: [{ field: "department", operator: "IS_ANY_OF", values: [String(found.id)] }, NOT_DONE] },
        }]
      : []
  }

  const issue = (issueId: string): ResolvedPin[] => {
    const found = issues[Number(issueId)]
    if (!found) {
      return []
    }
    const prefix = departments.find((candidate) => candidate.id === found.departmentId)?.issuePrefix
    const href = `/dashboard/issues/${found.id}`
    return [{
      pin: {
        kind: "issue",
        label: found.title,
        // Shared from a department the user isn't in: its prefix isn't known here.
        reference: prefix ? `${prefix}-${found.number}` : `#${found.number}`,
        status: { name: found.statusName, kind: found.statusKind },
        href,
        active: pathname === href,
      },
    }]
  }

  const resolve = ({ scope, viewId }: Pin): ResolvedPin[] => {
    if (scope === "issues") {
      return issuesView(viewId)
    }
    if (scope === "projects") {
      return project(viewId)
    }
    if (scope === "departments") {
      return department(viewId)
    }
    if (scope === "issue") {
      return issue(viewId)
    }
    const departmentId = departmentOfPinScope(scope)
    return departmentId === null ? [] : departmentView(departmentId, viewId)
  }

  const resolved = pins.flatMap((pin) => resolve(pin).map((item) => ({ ...item, scope: pin.scope, viewId: pin.viewId, id: `${pin.scope}:${pin.viewId}` })))
  const counts = useIssueCounts(
    {
      [ALL_ISSUES_COUNT]: { source: "organization", filters: [NOT_DONE] },
      ...Object.fromEntries(resolved.flatMap(({ id, countQuery }) => (countQuery ? [[id, countQuery]] : []))),
    },
    activeOrganizationId,
    refresh,
  )

  return {
    pins: resolved.map(({ pin, scope, viewId, id }): SidebarPin => ({ ...pin, scope, viewId, id, count: counts[id] })),
    openIssues: counts[ALL_ISSUES_COUNT] as number | undefined,
    allIssuesActive: onAllIssues && !narrowed,
  }
}
