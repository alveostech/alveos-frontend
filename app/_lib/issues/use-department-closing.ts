"use client"

import { useSyncExternalStore } from "react"

/** How a department closes finished issues. */
export type DepartmentClosing = {
  /** Close issues left in a Done status without a reply. */
  autoClose: boolean
  /** Days in a Done status before they close. */
  days: number
}

// Mock store until the API has the setting.
const closingByDepartment = new Map<number, DepartmentClosing>()
const listeners = new Set<() => void>()
const DEFAULT_CLOSING: DepartmentClosing = { autoClose: true, days: 7 }

const readClosing = (departmentId: number) => closingByDepartment.get(departmentId) ?? DEFAULT_CLOSING

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** A department's closing rule, and how to save it. */
export const useDepartmentClosing = (departmentId: number) => {
  const closing = useSyncExternalStore(
    subscribe,
    () => readClosing(departmentId),
    () => readClosing(departmentId),
  )

  return {
    closing,
    saveClosing: (next: DepartmentClosing) => {
      closingByDepartment.set(departmentId, next)
      listeners.forEach((listener) => listener())
    },
  }
}
