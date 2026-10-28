"use client"

import { useSyncExternalStore } from "react"

export const SLA_CLOCKS = ["always", "business", "alwaysRunning"] as const

export type SlaClock = (typeof SLA_CLOCKS)[number]

/** How a department numbers its issues and counts time towards SLA targets. */
export type DepartmentIssueSettings = {
  /** Prefix of every issue number, e.g. ACM → ACM-1042. */
  idPrefix: string
  slaClock: SlaClock
}

// Mock store until the API has the settings.
const settingsByDepartment = new Map<number, DepartmentIssueSettings>()
const listeners = new Set<() => void>()
const DEFAULT_SETTINGS: DepartmentIssueSettings = { idPrefix: "ACM", slaClock: "always" }

const readSettings = (departmentId: number) => settingsByDepartment.get(departmentId) ?? DEFAULT_SETTINGS

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** A department's issue settings, and how to save them. */
export const useDepartmentIssueSettings = (departmentId: number) => {
  const issueSettings = useSyncExternalStore(
    subscribe,
    () => readSettings(departmentId),
    () => readSettings(departmentId),
  )

  return {
    issueSettings,
    saveIssueSettings: (next: DepartmentIssueSettings) => {
      settingsByDepartment.set(departmentId, next)
      listeners.forEach((listener) => listener())
    },
  }
}
