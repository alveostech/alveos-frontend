"use client"

import { usePathname, useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { ALL_ISSUES_VIEW } from "@/app/_hooks/use-issues-view-query-state"
import { findMockProject } from "@/app/_lib/issues/projects-mock"
import { MOCK_SAVED_VIEWS } from "@/app/_lib/issues/saved-views-mock"
import { departmentPinScope, usePinnedViews } from "@/app/_providers/pinned-views-provider"
import { ISSUES_TABS } from "../issues/(list)/_tabs/tab-items"

export type SidebarSubItem = {
  id: string
  label: string
  href: string
  active: boolean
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

  const issues = (): SidebarSubItem[] =>
    pinnedIn("issues").flatMap((viewId) => {
      const tab = ISSUES_TABS.find((candidate) => candidate.id === viewId)
      return tab ? [{ id: tab.id, label: tIssues(tab.labelKey), href: tab.href, active: pathname === tab.href }] : []
    })

  // A department's views: every issue, plus the saved ones.
  const department = (departmentId: number): SidebarSubItem[] => {
    const baseHref = `/dashboard/departments/${departmentId}`
    const activeView = pathname === baseHref ? (searchParams.get("view") ?? ALL_ISSUES_VIEW) : null

    return pinnedIn(departmentPinScope(departmentId)).flatMap((viewId) => {
      const label =
        viewId === ALL_ISSUES_VIEW
          ? tDepartment("allIssues")
          : MOCK_SAVED_VIEWS.find((savedView) => savedView.id === viewId)?.name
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

  const projects = () =>
    pinnedIn("projects").flatMap((projectId) => {
      const found = findMockProject(Number(projectId))
      return found ? [{ id: found.id, name: found.name }] : []
    })

  return { issues, department, projects }
}
