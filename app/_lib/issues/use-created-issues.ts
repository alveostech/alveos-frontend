"use client"

import { useSyncExternalStore } from "react"
import { minutesFromNow, sla } from "./department-board-mock"
import { DEPARTMENT_STATUSES, SUPPORT_STATUSES } from "./mock-config"
import { findMockProject } from "./projects-mock"
import type { BoardIssue, IssueDetail, MultiDepartmentIssues, NewIssue } from "./types"
import type { SlaTargets } from "./use-department-issue-types"

// Mock store until the API has issue endpoints: the issues created from the
// New issue dialog, newest first, shown next to the mock fixtures. Lost on reload.
let createdIssues: IssueDetail[] = []
const listeners = new Set<() => void>()
let nextIssueId = 10000

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** A created issue by id, for the detail mock; `undefined` for any other id. */
export const findCreatedIssue = (issueId: number) => createdIssues.find((issue) => issue.id === issueId)

/**
 * Saves a new issue and returns it. `slaTargets` are its type's, when the type
 * has SLA switched on: the first-response clock starts now.
 */
export const createMockIssue = (input: NewIssue, createdBy: string, slaTargets: SlaTargets | null): IssueDetail => {
  const now = new Date().toISOString()
  const targets = slaTargets?.[input.priority]
  const { requester, ...fields } = input
  const issue: IssueDetail = {
    ...fields,
    id: nextIssueId++,
    sharedWithMe: false,
    sla: targets ? sla("firstResponse", targets.firstResponse * 60) : null,
    checklist: { done: 0, total: 0 },
    sharedWith: 0,
    updatedAt: now,
    requester: requester
      ? { name: requester, customer: true, channel: "internal" }
      : { name: createdBy, customer: false, channel: "internal" },
    openedAt: now,
    checklistItems: [],
    sources: [],
    conversation: [
      { id: 1, at: now, kind: "issueCreated", actor: createdBy, title: input.title, type: input.type.name, department: input.department.name },
    ],
    slaDetail: targets
      ? {
          firstResponse: { targetMinutes: targets.firstResponse * 60, metInMinutes: null },
          resolution: { targetMinutes: targets.resolution * 60, dueAt: minutesFromNow(targets.resolution * 60) },
          pausedMinutes: 0,
        }
      : null,
    visibility: {
      projectMembers: input.project ? (findMockProject(input.project.id)?.members.length ?? 0) : 0,
      projectMembersOutside: 0,
      sharedWith: [],
    },
  }
  createdIssues = [issue, ...createdIssues]
  listeners.forEach((listener) => listener())
  return issue
}

/** The issues created in this session, newest first. */
export const useCreatedIssues = () => useSyncExternalStore(subscribe, () => createdIssues, () => createdIssues)

/**
 * Puts created issues before the fetched ones, adding the departments they come
 * from when missing. Like the department board mock, a department without mock
 * statuses gets Support's.
 */
export const withCreatedIssues = (data: MultiDepartmentIssues, created: BoardIssue[]): MultiDepartmentIssues => {
  const departments = [...data.departments]
  for (const { department } of created) {
    if (!departments.some((entry) => entry.department.id === department.id)) {
      departments.push({ department, statuses: DEPARTMENT_STATUSES[department.id] ?? SUPPORT_STATUSES })
    }
  }
  return { ...data, departments, issues: [...created, ...data.issues] }
}
