"use client"

import { useSyncExternalStore } from "react"

// Mock store until the API can store department logos: data URLs, by department id.
const logoByDepartment = new Map<number, string | null>()
const listeners = new Set<() => void>()

const readLogo = (departmentId: number) => logoByDepartment.get(departmentId) ?? null

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** A department's logo (shown on its public page), and how to save it. */
export const useDepartmentLogo = (departmentId: number) => {
  const logo = useSyncExternalStore(
    subscribe,
    () => readLogo(departmentId),
    () => readLogo(departmentId),
  )

  return {
    logo,
    saveLogo: (next: string | null) => {
      logoByDepartment.set(departmentId, next)
      listeners.forEach((listener) => listener())
    },
  }
}
