"use client"

import { usePathname, useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import type { DepartmentOption } from "@/app/_hooks/use-organization-departments"
import { ALL_ISSUES_VIEW } from "@/app/_hooks/use-issues-view-query-state"
import { useProjects } from "@/app/_lib/issues/use-projects"
import { useIssueViewsOf } from "@/app/_lib/issues/use-issue-views"
import { departmentPinScope, usePinnedViews } from "@/app/_providers/pinned-views-provider"
import { savedViewHref, useSavedViews } from "@/app/_providers/saved-views-provider"
import { ISSUES_TABS } from "../issues/(list)/_tabs/tab-items"

export type SidebarSubItem = {
  id: string
  label: string
  href: string
  active: boolean
  /** Its own pinned views, in a nested dropdown. */
  subItems?: SidebarSubItem[]
}

/**
 * The pinned views and projects to list in the sidebar, resolved to names and
 * links in pin order. A pin whose view or project no longer exists is skipped.
 */
export const usePinnedSidebarItems = () => {
  const tIssues = useTranslations("issues.tabs")
  const tDepartment = useTranslations("department.issues")
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { pinnedIn } = usePinnedViews()
  // Only the pinned departments with a saved view pinned need their views, for the names
  const viewsOf = useIssueViewsOf(
    pinnedIn("departments").map(Number).filter((id) => pinnedIn(departmentPinScope(id)).some((viewId) => viewId !== ALL_ISSUES_VIEW)),
  )
  // "visible": a project can be pinned from "All I can see" without being in it
  const { projects: visibleProjects } = useProjects("visible")
  const { views: savedViews } = useSavedViews()

  const issues = (): SidebarSubItem[] =>
    pinnedIn("issues").flatMap((viewId) => {
      const tab = ISSUES_TABS.find((candidate) => candidate.id === viewId)
      if (tab) {
        return [{ id: tab.id, label: tIssues(tab.labelKey), href: tab.href, active: pathname === tab.href && !searchParams.has("view") }]
      }
      const savedView = savedViews.find((candidate) => candidate.id === viewId)
      return savedView
        ? [{ id: savedView.id, label: savedView.name, href: savedViewHref(savedView), active: pathname === savedView.path && searchParams.get("view") === savedView.id }]
        : []
    })

  // A department's views: every issue, plus the saved ones.
  const department = (departmentId: number): SidebarSubItem[] => {
    const baseHref = `/dashboard/departments/${departmentId}/issues`
    const activeView = pathname === baseHref ? (searchParams.get("view") ?? ALL_ISSUES_VIEW) : null

    return pinnedIn(departmentPinScope(departmentId)).flatMap((viewId) => {
      const label =
        viewId === ALL_ISSUES_VIEW
          ? tDepartment("allIssues")
          : viewsOf[departmentId]?.find((savedView) => savedView.id === viewId)?.name
      if (!label) {
        return []
      }
      return [
        {
          id: viewId,
          label,
          href: viewId === ALL_ISSUES_VIEW ? baseHref : `${baseHref}?view=${viewId}`,
          active: activeView === viewId,
        },
      ]
    })
  }

  const projects = (): SidebarSubItem[] =>
    pinnedIn("projects").flatMap((projectId) => {
      const found = visibleProjects?.find((project) => project.id === Number(projectId))
      if (!found) {
        return []
      }
      const href = `/dashboard/projects/${found.id}`
      return [
        {
          id: String(found.id),
          label: found.name,
          href,
          active: pathname === href || pathname.startsWith(`${href}/`),
        },
      ]
    })

  // Pinned departments among `openable` (those whose page the user can open), each with its own pinned views.
  const departments = (openable: DepartmentOption[]): SidebarSubItem[] =>
    pinnedIn("departments").flatMap((departmentId) => {
      const found = openable.find((candidate) => candidate.id === Number(departmentId))
      if (!found) {
        return []
      }
      const href = `/dashboard/departments/${found.id}`
      return [
        {
          id: String(found.id),
          label: found.name,
          href,
          active: pathname === href || pathname.startsWith(`${href}/`),
          subItems: department(found.id),
        },
      ]
    })

  return { issues, department, projects, departments }
}
