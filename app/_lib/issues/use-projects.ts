"use client"

import { useCallback, useEffect, useState } from "react"
import { useSession } from "@/app/_providers/session-provider"
import client from "@/sdk/client"
import { toProjectSummary } from "./projects-api"
import type { ProjectSummary } from "./types"

// One page, sorted by name — enough for a grid at MVP sizes.
const PAGE_SIZE = 100

type ProjectFilters = { search?: string, leadDepartmentId?: number | null }

/**
 * The projects of the active organization: those the user is in (`mine`), or all of them for its
 * admins (`organization`). `projects` is `null` while the first load runs.
 */
export const useProjects = (scope: "mine" | "organization", { search = "", leadDepartmentId = null }: ProjectFilters = {}) => {
  const { activeOrganizationId } = useSession()
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null)
  const [error, setError] = useState(false)
  const [version, setVersion] = useState(0)
  const query = search.trim()

  useEffect(() => {
    if (activeOrganizationId === null) {
      return
    }
    let cancelled = false
    const list = scope === "mine" ? client.projects.listMyProjects : client.projects.listOrganizationProjects

    void list({
      handler: { targetOrganizationId: activeOrganizationId },
      nItems: PAGE_SIZE,
      filters: [
        ...(query ? [{ field: "name" as const, operator: "CONTAINS" as const, values: [query] }] : []),
        ...(leadDepartmentId === null ? [] : [{ field: "leadDepartment" as const, operator: "IS_ANY_OF" as const, values: [String(leadDepartmentId)] }]),
      ],
    })
      .then(({ status, data }) => (status === 200 ? data.items.map(toProjectSummary) : null))
      .catch(() => null)
      .then((loaded) => {
        if (!cancelled) {
          setError(loaded === null)
          setProjects((current) => loaded ?? current)
        }
      })

    return () => {
      cancelled = true
    }
  }, [activeOrganizationId, scope, query, leadDepartmentId, version])

  return { projects, error, reload: useCallback(() => setVersion((current) => current + 1), []) }
}

/** One project; `notFound` also covers one the user can't reach, since the API doesn't tell them apart. */
export const useProjectDetail = (projectId: number) => {
  const [state, setState] = useState<{ projectId: number, project: ProjectSummary | null } | null>(null)

  useEffect(() => {
    let cancelled = false

    void client.projects.getProject({ handler: { targetProjectId: projectId } })
      .then(({ status, data }) => (status === 200 ? toProjectSummary(data) : null))
      .catch(() => null)
      .then((project) => {
        if (!cancelled) {
          setState({ projectId, project })
        }
      })

    return () => {
      cancelled = true
    }
  }, [projectId])

  const current = state?.projectId === projectId ? state : null
  return {
    project: current?.project ?? null,
    loading: current === null,
    notFound: current !== null && current.project === null,
    /** Replaces the loaded project, e.g. after a save. */
    setProject: (project: ProjectSummary) => setState({ projectId, project }),
  }
}

/** Whether the user manages the project: its admins, plus org admins and the lead department's admins. */
export const useCanManageProject = (project: Pick<ProjectSummary, "myRole" | "leadDepartment">) => {
  const { memberships, activeOrganizationId } = useSession()
  const membership = memberships.find(({ organizationId }) => organizationId === activeOrganizationId)
  return project.myRole === "ADMIN"
    || membership?.role === "ADMIN"
    || (membership?.departmentUsers ?? []).some(({ role, department }) => role === "ADMIN" && department.id === project.leadDepartment.id)
}
