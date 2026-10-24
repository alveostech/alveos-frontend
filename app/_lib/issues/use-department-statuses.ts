"use client"

import { useSyncExternalStore } from "react"
import { MOCK_BOARD_ISSUES, MOCK_BOARD_STATUSES } from "./department-board-mock"
import type { IssueStatus, IssueStatusKind } from "./types"

/** A status as the department's settings show it: with how many issues use it. */
export type DepartmentStatus = IssueStatus & { issueCount: number }

// Mock store until the API has status endpoints: shared by every component that
// reads a department's statuses, and kept while moving between settings sections.
const statusesByDepartment = new Map<number, DepartmentStatus[]>()
const listeners = new Set<() => void>()
let nextStatusId = 1000

const initialStatuses = (): DepartmentStatus[] =>
  MOCK_BOARD_STATUSES.map((status) => ({
    ...status,
    issueCount: MOCK_BOARD_ISSUES.filter((issue) => issue.status.id === status.id).length,
  }))

const readStatuses = (departmentId: number) => {
  let statuses = statusesByDepartment.get(departmentId)
  if (!statuses) {
    statuses = initialStatuses()
    statusesByDepartment.set(departmentId, statuses)
  }
  return statuses
}

const writeStatuses = (departmentId: number, statuses: DepartmentStatus[]) => {
  statusesByDepartment.set(departmentId, statuses)
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** A department always needs at least one Open and one Done status. */
export const hasRequiredKinds = (statuses: Pick<IssueStatus, "kind">[]) =>
  statuses.some((status) => status.kind === "open") && statuses.some((status) => status.kind === "done")

/** A status's kind can change only while no issue uses it, and never away from the last Open or Done. */
export const canChangeKind = (statuses: DepartmentStatus[], status: DepartmentStatus, kind: IssueStatusKind) =>
  status.issueCount === 0
  && hasRequiredKinds(statuses.map((current) => (current.id === status.id ? { kind } : current)))

/** Any status can be deleted except the last Open or Done; its issues move to another first. */
export const canDeleteStatus = (statuses: DepartmentStatus[], status: DepartmentStatus) =>
  hasRequiredKinds(statuses.filter((current) => current.id !== status.id))

/** A department's statuses, in board order, and the edits its admins can make to them. */
export const useDepartmentStatuses = (departmentId: number) => {
  const statuses = useSyncExternalStore(
    subscribe,
    () => readStatuses(departmentId),
    () => readStatuses(departmentId),
  )

  const update = (change: (current: DepartmentStatus[]) => DepartmentStatus[]) =>
    writeStatuses(departmentId, change(readStatuses(departmentId)))

  return {
    statuses,
    addStatus: (name: string, kind: IssueStatusKind) =>
      update((current) => [...current, { id: nextStatusId++, name, kind, issueCount: 0 }]),
    renameStatus: (id: number, name: string) =>
      update((current) => current.map((status) => (status.id === id ? { ...status, name } : status))),
    changeKind: (id: number, kind: IssueStatusKind) =>
      update((current) => current.map((status) => (status.id === id ? { ...status, kind } : status))),
    /** Removes a status; its issues, if any, move to `moveToId`. */
    deleteStatus: (id: number, moveToId?: number) =>
      update((current) => {
        const moving = current.find((status) => status.id === id)?.issueCount ?? 0
        return current
          .filter((status) => status.id !== id)
          .map((status) => (status.id === moveToId ? { ...status, issueCount: status.issueCount + moving } : status))
      }),
    /** Moves a status to `index` in board order. */
    moveStatus: (id: number, index: number) =>
      update((current) => {
        const moving = current.find((status) => status.id === id)
        if (!moving) {
          return current
        }
        const rest = current.filter((status) => status.id !== id)
        return [...rest.slice(0, index), moving, ...rest.slice(index)]
      }),
  }
}
