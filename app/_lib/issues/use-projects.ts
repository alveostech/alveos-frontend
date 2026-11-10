"use client"

import { useCallback, useEffect, useState } from "react"
import { useSession } from "@/app/_providers/session-provider"
import type { ProjectAudienceSchema } from "@/sdk/api"
import client from "@/sdk/client"
import { useProjectsVersion } from "./project-events"
import { toProjectSummary } from "./projects-api"
import type { ProjectSummary } from "./types"

// One page, sorted by name — enough for a grid at MVP sizes.
const PAGE_SIZE = 100

/** `archived`, for the organization's projects: the archived ones (true), the others (false), or both (left out). */
type ProjectFilters = { search?: string, leadDepartmentId?: number | null, archived?: boolean }

/**
 * The projects of the active organization: those the user is in (`mine`), those they're in or
 * supervise (`visible`), or all of them, archived ones too, for its admins (`organization`).
 * `projects` is `null` while the first load runs.
 */
export const useProjects = (scope: "mine" | "visible" | "organization", { search = "", leadDepartmentId = null, archived }: ProjectFilters = {}) => {
  const { activeOrganizationId } = useSession()
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null)
  const [error, setError] = useState(false)
  const [version, setVersion] = useState(0)
  // Another view created, saved or deleted a project
  const projectsVersion = useProjectsVersion()
  const query = search.trim()

  useEffect(() => {
    if (activeOrganizationId === null) {
      return
    }
    let cancelled = false
    const body = {
      handler: { targetOrganizationId: activeOrganizationId },
      nItems: PAGE_SIZE,
      filters: [
        ...(query ? [{ field: "name" as const, operator: "CONTAINS" as const, values: [query] }] : []),
        ...(leadDepartmentId === null ? [] : [{ field: "leadDepartment" as const, operator: "IS_ANY_OF" as const, values: [String(leadDepartmentId)] }]),
      ],
    }
    const request = scope === "organization"
      ? client.projects.listOrganizationProjects({ ...body, archived })
      : { mine: client.projects.listMyProjects, visible: client.projects.listVisibleProjects }[scope](body)

    void request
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
  }, [activeOrganizationId, scope, query, leadDepartmentId, archived, version, projectsVersion])

  return { projects, error, reload: useCallback(() => setVersion((current) => current + 1), []) }
}

/** One project, or none to load for `null`; `notFound` also covers one the user can't reach, since the API doesn't tell them apart. */
export const useProjectDetail = (projectId: number | null) => {
  const [state, setState] = useState<{ projectId: number | null, project: ProjectSummary | null } | null>(null)

  useEffect(() => {
    if (projectId === null) {
      return
    }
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

/** The projects a user is in, and the ones they aren't, among those given. */
export const userProjects = (projects: ProjectSummary[], userId: number) => {
  const rows = projects.map((project) => ({
    id: project.id,
    name: project.name,
    issues: project.issueCounts.OPEN + project.issueCounts.WAITING + project.issueCounts.DONE,
    member: project.members.some((member) => member.id === userId),
  }))
  return { member: rows.filter(({ member }) => member), other: rows.filter(({ member }) => !member) }
}

/** Who sees the project through their role, and who doesn't; `version` loads it again, e.g. when members change. */
export const useProjectAudience = (projectId: number, version: number) => {
  const [audience, setAudience] = useState<ProjectAudienceSchema | null>(null)

  useEffect(() => {
    let cancelled = false

    void client.projects.getProjectAudience({ handler: { targetProjectId: projectId } })
      .then(({ status, data }) => (status === 200 ? data : null))
      .catch(() => null)
      .then((loaded) => {
        if (!cancelled) {
          setAudience(loaded)
        }
      })

    return () => {
      cancelled = true
    }
  }, [projectId, version])

  return audience
}

/** Whether the user manages the project: its admins, plus org admins and the lead department's admins. */
export const useCanManageProject = (project: Pick<ProjectSummary, "myRole" | "leadDepartment">) => {
  const { memberships, activeOrganizationId } = useSession()
  const membership = memberships.find(({ organizationId }) => organizationId === activeOrganizationId)
  return project.myRole === "ADMIN"
    || membership?.role === "ADMIN"
    || (membership?.departmentUsers ?? []).some(({ role, department }) => role === "ADMIN" && department.id === project.leadDepartment.id)
}
