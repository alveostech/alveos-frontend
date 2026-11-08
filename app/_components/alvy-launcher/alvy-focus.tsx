"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"

/** The project, department or issue a page shows: Alvy's side panel mentions it in the question (`@ref`). */
export type AlvyFocus = { kind: "project" | "department" | "issue", ref: string }

type AlvyFocusContextValue = {
  focus: AlvyFocus | null
  setFocus: (focus: AlvyFocus | null) => void
}

const AlvyFocusContext = createContext<AlvyFocusContextValue | null>(null)

/** What the page on screen is about, for Alvy's side panel; pages say it with `useAlvyFocus`. */
export const AlvyFocusProvider = ({ children }: { children: ReactNode }) => {
  const [focus, setFocus] = useState<AlvyFocus | null>(null)
  return <AlvyFocusContext.Provider value={{ focus, setFocus }}>{children}</AlvyFocusContext.Provider>
}

/** The project, department or issue on screen, `null` on other pages. */
export const useAlvyFocusValue = () => useContext(AlvyFocusContext)?.focus ?? null

/** Tells Alvy's side panel what the page shows, while it's on screen; `null` while it's still loading. */
export const useAlvyFocus = (focus: AlvyFocus | null) => {
  const setFocus = useContext(AlvyFocusContext)?.setFocus
  const kind = focus?.kind
  const ref = focus?.ref

  useEffect(() => {
    if (!setFocus || !kind || !ref) {
      return
    }
    setFocus({ kind, ref })
    return () => setFocus(null)
  }, [setFocus, kind, ref])
}
