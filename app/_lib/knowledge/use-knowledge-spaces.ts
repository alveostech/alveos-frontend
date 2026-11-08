"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import { useProjects } from "@/app/_lib/issues/use-projects"
import { useSession } from "@/app/_providers/session-provider"
import type { KnowledgeSpace } from "./types"

type DepartmentSummary = { id: number, name: string }

// Loaded in a single page: the space tree lists every department at once.
const ALL_DEPARTMENTS_PAGE_SIZE = 500

/**
 * The knowledge spaces the current user can read in the active organization:
 * the organization's own, then one per department — every department for an
 * organization admin, the user's own departments otherwise — then one per
 * project they're in or supervise. Archived projects aren't listed: their
 * space is read-only, opened from the project itself.
 */
export const useKnowledgeSpaces = () => {
  const {
    loading: sessionLoading,
    memberships,
    activeOrganizationId,
  } = useSession()
  const membership = memberships.find(
    (m) => m.organizationId === activeOrganizationId,
  )
  const isOrgAdmin = membership?.role === "ADMIN"
  // a failure only leaves the project spaces out
  const { projects, error: projectsError } = useProjects("visible")
  const [allDepartments, setAllDepartments] = useState<
    DepartmentSummary[] | null
  >(null)

  useEffect(() => {
    if (!isOrgAdmin || activeOrganizationId === null) {
      return
    }

    let cancelled = false

    void client.departments
      .listOrganizationDepartments({
        handler: { targetOrganizationId: activeOrganizationId },
        nItems: ALL_DEPARTMENTS_PAGE_SIZE,
        sorter: "name",
      })
      .then(({ status, data }) => {
        if (!cancelled) {
          // On failure, fall back to the departments the admin belongs to.
          setAllDepartments(status === 200 ? data.items : [])
        }
      })

    return () => {
      cancelled = true
    }
  }, [isOrgAdmin, activeOrganizationId])

  const ownDepartments = (membership?.departmentUsers ?? [])
    .map(({ department }) => department)
    .sort((a, b) => a.name.localeCompare(b.name))

  const departments =
    isOrgAdmin && allDepartments?.length ? allDepartments : ownDepartments

  const spaces: KnowledgeSpace[] = membership
    ? [
        { departmentId: null, projectId: null, name: membership.organization.name },
        ...departments.map(({ id, name }) => ({ departmentId: id, projectId: null, name })),
        ...(projects ?? [])
          .filter(({ status }) => status !== "ARCHIVED")
          .map(({ id, name }) => ({ departmentId: null, projectId: id, name, writable: true })),
      ]
    : []

  return {
    loading: sessionLoading || (isOrgAdmin && allDepartments === null) || (projects === null && !projectsError),
    membership,
    spaces,
  }
}
