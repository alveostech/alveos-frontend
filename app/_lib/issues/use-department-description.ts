"use client"

import { useSyncExternalStore } from "react"

// Mock store until the API has a department description. Seeded for the demo seed's
// Development department (id 2 on a fresh `db seed`), so the overview card shows one.
const descriptionByDepartment = new Map<number, string>([
  [2, "Builds and maintains the X200 firmware and the customer portal. Handles bugs reported by Support and new feature requests."],
])
const listeners = new Set<() => void>()

const readDescription = (departmentId: number) => descriptionByDepartment.get(departmentId) ?? ""

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Saves a department's short description; usable outside components, e.g. right after creating it. */
export const saveDepartmentDescription = (departmentId: number, next: string) => {
  descriptionByDepartment.set(departmentId, next)
  listeners.forEach((listener) => listener())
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
    saveDescription: (next: string) => saveDepartmentDescription(departmentId, next),
  }
}
