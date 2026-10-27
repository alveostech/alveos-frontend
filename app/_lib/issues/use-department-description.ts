"use client"

import { useSyncExternalStore } from "react"

// Mock store until the API has a department description.
const descriptionByDepartment = new Map<number, string>()
const listeners = new Set<() => void>()

const readDescription = (departmentId: number) => descriptionByDepartment.get(departmentId) ?? ""

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** A department's short description, and how to save it. */
export const useDepartmentDescription = (departmentId: number) => {
  const description = useSyncExternalStore(
    subscribe,
    () => readDescription(departmentId),
    () => readDescription(departmentId),
  )

  return {
    description,
    saveDescription: (next: string) => {
      descriptionByDepartment.set(departmentId, next)
      listeners.forEach((listener) => listener())
    },
  }
}
