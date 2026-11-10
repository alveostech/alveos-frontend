"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import client from "@/sdk/client"
import type { ProjectDepartmentSchema } from "@/sdk/api"
import { useIssuesVersion } from "./issue-events"
import { toDateKey } from "./my-work"
import type { BoardIssue, MultiDepartmentIssues, ProjectSummary } from "./types"
import { toBoardIssue } from "./use-department-issues"
import type { OrganizationIssueFilter } from "./use-issue-chip-filters"

// A project's board groups everything, so it reads every page of its issues.
const PAGE_SIZE = 100

/** A project's issues; its departments come lead first. */
export type ProjectIssuesData = MultiDepartmentIssues

const loadProjectIssues = async(projectId: number, filters: OrganizationIssueFilter[]): Promise<BoardIssue[] | null> => {
  const issues: BoardIssue[] = []
  for (let page = 1; ; page++) {
    const { status, data } = await client.issues.listProjectIssues({
      handler: { targetProjectId: projectId },
      page,
      nItems: PAGE_SIZE,
      sorter: "-updateTimestamp",
      filters,
    })
    if (status !== 200) {
      return null
    }
    issues.push(...data.items.map(toBoardIssue))
    if (page >= data.pagination.totalPages) {
      return issues
    }
  }
}

/**
 * A project's issues, from every department they come from, narrowed by `filters`, and each
 * department's statuses, and what each department's Assignee and Type chips offer (`departmentOptions`,
 * not narrowed by `filters`). `moveIssue` changes an issue's status, shown at once and undone if the
 * API refuses it.
 */
export const useProjectIssues = (project: Pick<ProjectSummary, "id">, filters: OrganizationIssueFilter[] = []) => {
  const [departments, setDepartments] = useState<ProjectDepartmentSchema[] | null>(null)
  const [issues, setIssues] = useState<BoardIssue[] | null>(null)
  const [clock, setClock] = useState({ now: 0, today: "" })
  const [error, setError] = useState(false)
  const issuesVersion = useIssuesVersion()
  // Bumped whenever a load starts: answers to older ones are ignored.
  const generation = useRef(0)
  // Callers build `filters` on every render: the load follows its content, not its identity
  const filtersKey = JSON.stringify(filters)

  const load = useCallback(async() => {
    const forGeneration = ++generation.current
    const [loaded, statuses] = await Promise.all([
      loadProjectIssues(project.id, JSON.parse(filtersKey) as OrganizationIssueFilter[]).catch(() => null),
      client.projects.listProjectDepartments({ handler: { targetProjectId: project.id } }).catch(() => null),
    ])
    if (generation.current !== forGeneration) {
      return
    }
    if (!loaded || statuses?.status !== 200) {
      setError(true)
      return
    }
    setError(false)
    setIssues(loaded)
    setDepartments(statuses.data)
    setClock({ now: Date.now(), today: toDateKey(new Date()) })
  }, [project.id, filtersKey])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load, issuesVersion])

  // `reopenReason`: required to move a closed issue out of Done
  const moveIssue = async(issueId: number, toStatusId: number, reopenReason?: string) => {
    const status = departments?.flatMap((entry) => entry.statuses).find((candidate) => candidate.id === toStatusId)
    if (!status) {
      return true
    }
    setIssues((current) => current?.map((issue) => (issue.id === issueId ? { ...issue, status } : issue)) ?? null)
    try {
      const { status: responseStatus } = await client.issues.updateIssue({
        handler: { targetIssueId: issueId },
        issueId,
        statusId: toStatusId,
        reopenReason,
      })
      if (responseStatus === 200) {
        return true
      }
    } catch {
      // handled below, like a refusal
    }
    void load()
    return false
  }

  const data: ProjectIssuesData | null = departments && issues && { departments, issues, ...clock }
  return { data, departmentOptions: departments ?? undefined, loading: data === null && !error, error, moveIssue }
}
