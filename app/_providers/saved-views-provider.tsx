"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import type { AppliedFilter } from "@/app/_components/add-filter-popover/AddFilterPopover"
import type { SavedViewDraft } from "@/app/_components/save-view-button/SaveViewButton"
import { useSession } from "@/app/_providers/session-provider"

const VIEW_PARAM = "view"

/** A view saved on the Issues page, shown as a tab next to its default views. */
export type IssuesSavedView = Omit<SavedViewDraft, "layout"> & {
  id: string
  /** The Issues tab it was saved on. */
  path: string
  /** That tab's URL query when it was saved: its chips and layout. */
  query: string
  appliedFilters: AppliedFilter[]
}

type SavedViewsContextValue = {
  views: IssuesSavedView[]
  addView: (view: IssuesSavedView) => void
  removeView: (viewId: string) => void
}

const SavedViewsContext = createContext<SavedViewsContextValue | null>(null)

const readStoredViews = (storageKey: string): IssuesSavedView[] => {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? "[]")
    return Array.isArray(stored) ? (stored as IssuesSavedView[]) : []
  } catch {
    return []
  }
}

const writeStoredViews = (storageKey: string, views: IssuesSavedView[]): void => {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(views))
  } catch {
    // localStorage unavailable (private mode, etc.) — views just won't persist.
  }
}

/**
 * The Issues page's saved views, each user's own in each organization. Kept in this
 * browser's localStorage until saved views come from the API.
 */
export const SavedViewsProvider = ({ children }: { children: ReactNode }) => {
  const { user, activeOrganizationId } = useSession()
  const [views, setViews] = useState<IssuesSavedView[]>([])
  const storageKey = user && activeOrganizationId !== null ? `issuesSavedViews:${user.id}:${activeOrganizationId}` : null

  useEffect(() => {
    // Synced post-mount: the server render has no access to localStorage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setViews(storageKey ? readStoredViews(storageKey) : [])
  }, [storageKey])

  const store = (next: IssuesSavedView[]) => {
    setViews(next)
    if (storageKey) {
      writeStoredViews(storageKey, next)
    }
  }

  return (
    <SavedViewsContext.Provider
      value={{
        views,
        addView: (view) => store([...views, view]),
        removeView: (viewId) => store(views.filter((view) => view.id !== viewId)),
      }}
    >
      {children}
    </SavedViewsContext.Provider>
  )
}

export const useSavedViews = (): SavedViewsContextValue => {
  const value = useContext(SavedViewsContext)
  if (!value) {
    throw new Error("useSavedViews must be used within a SavedViewsProvider")
  }
  return value
}

/** Where a saved view's tab leads: its Issues tab, with its chips and layout in the URL. */
export const savedViewHref = ({ id, path, query }: IssuesSavedView) => {
  const params = new URLSearchParams(query)
  params.set(VIEW_PARAM, id)
  return `${path}?${params.toString()}`
}

/** The saved view open on the current page, if any. */
export const useActiveSavedView = () => {
  const { views } = useSavedViews()
  const viewId = useSearchParams().get(VIEW_PARAM)
  return views.find((view) => view.id === viewId) ?? null
}

/** Saves the current Issues tab, with what's picked in its URL, as a new view. */
export const useSaveIssuesView = () => {
  const { addView } = useSavedViews()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  return ({ layout, ...draft }: SavedViewDraft & { appliedFilters: AppliedFilter[] }) => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete(VIEW_PARAM)
    if (layout) {
      params.set("layout", layout)
    }
    addView({ ...draft, id: String(Date.now()), path: pathname, query: params.toString() })
    return true
  }
}
