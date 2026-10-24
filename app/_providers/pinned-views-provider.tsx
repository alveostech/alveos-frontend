"use client"

import { createContext, useContext, useState, type ReactNode } from "react"

/**
 * What a pin belongs to: views of the Issues page, of a department or of a
 * project, or (`projects`) the projects themselves.
 */
export type PinScope = "issues" | "projects" | `department-${number}` | `project-${number}`

export const departmentPinScope = (departmentId: number): PinScope => `department-${departmentId}`

export const projectPinScope = (projectId: number): PinScope => `project-${projectId}`

type PinnedViewsContextValue = {
  /** The ids of a scope's pinned views, in the order they were pinned. */
  pinnedIn: (scope: PinScope) => string[]
  isPinned: (scope: PinScope, viewId: string) => boolean
  togglePin: (scope: PinScope, viewId: string) => void
}

const PinnedViewsContext = createContext<PinnedViewsContextValue | null>(null)

const NO_PINS: string[] = []

/**
 * The views (and projects) pinned to the sidebar, shared by the sidebar and the pages that
 * pin them. Only view ids are kept: whoever shows a pin resolves its name and
 * link. Held in memory only (lost on refresh) until saved views come from the API.
 */
export const PinnedViewsProvider = ({ children }: { children: ReactNode }) => {
  const [pins, setPins] = useState<Partial<Record<PinScope, string[]>>>({})

  const pinnedIn = (scope: PinScope) => pins[scope] ?? NO_PINS

  const togglePin = (scope: PinScope, viewId: string) =>
    setPins((current) => {
      const ids = current[scope] ?? NO_PINS
      return {
        ...current,
        [scope]: ids.includes(viewId) ? ids.filter((id) => id !== viewId) : [...ids, viewId],
      }
    })

  return (
    <PinnedViewsContext.Provider
      value={{
        pinnedIn,
        isPinned: (scope, viewId) => pinnedIn(scope).includes(viewId),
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
