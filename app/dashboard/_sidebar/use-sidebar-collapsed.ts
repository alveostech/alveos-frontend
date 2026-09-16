import { useEffect, useState } from "react"

const STORAGE_KEY = "sidebarCollapsed"

const readStoredCollapsed = (): boolean => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true"
  } catch {
    return false
  }
}

const writeStoredCollapsed = (collapsed: boolean): void => {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(collapsed))
  } catch {
    // localStorage unavailable (private mode, etc.) — collapsed state just won't persist.
  }

  // Mirrors the pre-hydration attribute set by the inline script in
  // app/layout.tsx, so toggling after mount doesn't leave it stuck.
  document.documentElement.toggleAttribute("data-sidebar-collapsed", collapsed)
}

export const useSidebarCollapsed = () => {
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    // Deliberately synced post-mount, not via a lazy initializer: the server
    // render has no access to localStorage, so applying it here (rather than
    // during the first client render) keeps that first render hydration-safe.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCollapsed(readStoredCollapsed())
  }, [])

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev
      writeStoredCollapsed(next)
      return next
    })
  }

  return { collapsed, toggleCollapsed }
}
