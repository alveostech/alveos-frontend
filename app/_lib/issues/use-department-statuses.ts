"use client"

import { useEffect, useSyncExternalStore } from "react"
import client from "@/sdk/client"
import type { IssueStatus, IssueStatusKind } from "./types"

/** A status as the department's settings show it: with how many issues use it. */
export type DepartmentStatus = IssueStatus & { issueCount: number }

type Entry = {
  /** `null` while loading. */
  statuses: DepartmentStatus[] | null
  error: boolean
}

// Shared by every component that reads a department's statuses (the settings nav count, the
// statuses page, the department card), so an edit on one shows on the others without a refetch.
const entries = new Map<number, Entry>()
const listeners = new Set<() => void>()
const LOADING: Entry = { statuses: null, error: false }

const write = (departmentId: number, entry: Entry) => {
  entries.set(departmentId, entry)
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const toDepartmentStatuses = (statuses: DepartmentStatus[]): DepartmentStatus[] =>
  statuses.map(({ id, name, kind, issueCount }) => ({ id, name, kind, issueCount }))

const load = async(departmentId: number) => {
  try {
    const { status, data } = await client.issueStatuses.listIssueStatuses({ handler: { targetDepartmentId: departmentId } })
    write(departmentId, status === 200 ? { statuses: toDepartmentStatuses(data), error: false } : { statuses: null, error: true })
  } catch {
    write(departmentId, { statuses: null, error: true })
  }
}

/** A department always needs at least one Open and one Done status. */
export const hasRequiredKinds = (statuses: Pick<IssueStatus, "kind">[]) =>
  statuses.some((status) => status.kind === "OPEN") && statuses.some((status) => status.kind === "DONE")

/** A status's kind can change only while no issue uses it, and never away from the last Open or Done. */
export const canChangeKind = (statuses: DepartmentStatus[], status: DepartmentStatus, kind: IssueStatusKind) =>
  status.issueCount === 0
  && hasRequiredKinds(statuses.map((current) => (current.id === status.id ? { kind } : current)))

/** Any status can be deleted except the last Open or Done; its issues move to another first. */
export const canDeleteStatus = (statuses: DepartmentStatus[], status: DepartmentStatus) =>
  hasRequiredKinds(statuses.filter((current) => current.id !== status.id))

/**
 * A department's statuses, in board order, and the edits its admins can make to them.
 * Every save resolves to whether it worked; a refused one reloads the list from the API.
 */
export const useDepartmentStatuses = (departmentId: number) => {
  const entry = useSyncExternalStore(
    subscribe,
    () => entries.get(departmentId) ?? LOADING,
    () => LOADING,
  )

  useEffect(() => {
    // 0 stands for "no department" (e.g. issues across departments): nothing to load
    if (departmentId > 0 && !entries.has(departmentId)) {
      void load(departmentId)
    }
  }, [departmentId])

  const handler = { targetDepartmentId: departmentId }
  const current = () => entries.get(departmentId)?.statuses ?? []
  const setLocal = (statuses: DepartmentStatus[]) => write(departmentId, { statuses, error: false })

  /** Keeps the local list when the API accepted the change, reloads it otherwise. */
  const settle = async(request: Promise<{ status: number }>) => {
    try {
      if ((await request).status === 200) {
        return true
      }
    } catch {
      // handled below, like a refusal
    }
    await load(departmentId)
    return false
  }

  return {
    /** Empty while loading or after an error. */
    statuses: entry.statuses ?? [],
    loading: entry.statuses === null && !entry.error,
    error: entry.error,
    addStatus: async(name: string, kind: IssueStatusKind) => {
      try {
        const { status, data } = await client.issueStatuses.createIssueStatus({ handler, name, kind })
        if (status === 200) {
          // a new status has no issues yet
          setLocal([...current(), { id: data.id, name: data.name, kind: data.kind, issueCount: 0 }])
          return true
        }
      } catch {
        // handled below, like a refusal
      }
      await load(departmentId)
      return false
    },
    /** Shows a new name while it's typed; `saveName` sends it. */
    previewName: (id: number, name: string) =>
      setLocal(current().map((status) => (status.id === id ? { ...status, name } : status))),
    saveName: (id: number, name: string) => {
      setLocal(current().map((status) => (status.id === id ? { ...status, name } : status)))
      return settle(client.issueStatuses.updateIssueStatus({ handler, statusId: id, name }))
    },
    changeKind: (id: number, kind: IssueStatusKind) => {
      setLocal(current().map((status) => (status.id === id ? { ...status, kind } : status)))
      return settle(client.issueStatuses.updateIssueStatus({ handler, statusId: id, kind }))
    },
    /** Moves a status to `index` on screen while it's dragged; `saveMove` sends where it ended up. */
    previewMove: (id: number, index: number) => {
      const statuses = current()
      const moving = statuses.find((status) => status.id === id)
      if (!moving) {
        return
      }
      const rest = statuses.filter((status) => status.id !== id)
      setLocal([...rest.slice(0, index), moving, ...rest.slice(index)])
    },
    saveMove: (id: number) =>
      settle(client.issueStatuses.moveIssueStatus({ handler, statusId: id, position: current().findIndex((status) => status.id === id) })),
    /** `moveToId` takes the status's issues, required while it has some. */
    deleteStatus: (id: number, moveToId?: number) => {
      const moved = current().find((status) => status.id === id)?.issueCount ?? 0
      setLocal(current()
        .filter((status) => status.id !== id)
        .map((status) => (status.id === moveToId ? { ...status, issueCount: status.issueCount + moved } : status)))
      return settle(client.issueStatuses.deleteIssueStatus({ handler, statusId: id, replacementStatusId: moveToId }))
    },
  }
}
