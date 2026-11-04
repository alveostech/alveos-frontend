"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { useSession } from "@/app/_providers/session-provider"

/**
 * What a pin belongs to: views of the Issues page or of a department, or
 * (`projects`, `departments`, `issue`) the projects, departments and issues themselves.
 */
export type PinScope = "issues" | "projects" | "departments" | "issue" | `department-${number}`

export type Pin = { scope: PinScope, viewId: string }

const DEPARTMENT_SCOPE_PREFIX = "department-"

export const departmentPinScope = (departmentId: number): PinScope => `${DEPARTMENT_SCOPE_PREFIX}${departmentId}`

/** The department whose views a scope holds; `null` for any other scope. */
export const departmentOfPinScope = (scope: PinScope): number | null =>
  scope.startsWith(DEPARTMENT_SCOPE_PREFIX) ? Number(scope.slice(DEPARTMENT_SCOPE_PREFIX.length)) : null

type PinnedViewsContextValue = {
  /** Every pin, in the order they were pinned. */
  pins: Pin[]
  isPinned: (scope: PinScope, viewId: string) => boolean
  togglePin: (scope: PinScope, viewId: string) => void
}

const PinnedViewsContext = createContext<PinnedViewsContextValue | null>(null)

const readStoredPins = (storageKey: string): Pin[] => {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? "[]")
    return Array.isArray(stored) ? (stored as Pin[]) : []
  } catch {
    return []
  }
}

const writeStoredPins = (storageKey: string, pins: Pin[]): void => {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(pins))
  } catch {
    // localStorage unavailable (private mode, etc.) — pins just won't persist.
  }
}

const matches = (pin: Pin, scope: PinScope, viewId: string) => pin.scope === scope && pin.viewId === viewId

/**
 * What's pinned to the sidebar, shared by the sidebar and the pages that pin it. Only ids are
 * kept: whoever shows a pin resolves its name and link. Each user's own in each organization,
 * kept in this browser's localStorage until pins come from the API.
 */
export const PinnedViewsProvider = ({ children }: { children: ReactNode }) => {
  const { user, activeOrganizationId } = useSession()
  const [pins, setPins] = useState<Pin[]>([])
  const storageKey = user && activeOrganizationId !== null ? `sidebarPins:${user.id}:${activeOrganizationId}` : null

  useEffect(() => {
    // Synced post-mount: the server render has no access to localStorage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPins(storageKey ? readStoredPins(storageKey) : [])
  }, [storageKey])

  const togglePin = (scope: PinScope, viewId: string) => {
    const next = pins.some((pin) => matches(pin, scope, viewId))
      ? pins.filter((pin) => !matches(pin, scope, viewId))
      : [...pins, { scope, viewId }]
    setPins(next)
    if (storageKey) {
      writeStoredPins(storageKey, next)
    }
  }

  return (
    <PinnedViewsContext.Provider
      value={{
        pins,
        isPinned: (scope, viewId) => pins.some((pin) => matches(pin, scope, viewId)),
        togglePin,
      }}
    >
      {children}
    </PinnedViewsContext.Provider>
  )
}

export const usePinnedViews = (): PinnedViewsContextValue => {
  const value = useContext(PinnedViewsContext)
  if (!value) {
    throw new Error("usePinnedViews must be used within a PinnedViewsProvider")
  }
  return value
}
