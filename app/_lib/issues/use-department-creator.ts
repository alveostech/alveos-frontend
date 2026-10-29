"use client"

import { useSyncExternalStore } from "react"
import type { AvatarColor } from "@/app/_components/avatar/Avatar"

export type DepartmentCreator = { name: string, avatarColor?: AvatarColor }

// Mock store until the API records who created a department. Seeded for the demo seed's
// departments (ids 1–3 on a fresh `db seed`), all created by its organization admin.
const creatorByDepartment = new Map<number, DepartmentCreator>([
  [1, { name: "Ada Admin" }],
  [2, { name: "Ada Admin" }],
  [3, { name: "Ada Admin" }],
])
const listeners = new Set<() => void>()

const readCreator = (departmentId: number) => creatorByDepartment.get(departmentId) ?? null

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Records who created a department; usable outside components, e.g. right after creating it. */
export const saveDepartmentCreator = (departmentId: number, creator: DepartmentCreator) => {
  creatorByDepartment.set(departmentId, creator)
  listeners.forEach((listener) => listener())
}

/** Who created a department; `null` when unknown. */
export const useDepartmentCreator = (departmentId: number) =>
  useSyncExternalStore(
    subscribe,
    () => readCreator(departmentId),
    () => readCreator(departmentId),
  )
