import { useEffect, useState } from "react"

const STORAGE_KEY = "sidebarIssuesOpen"

const readStoredOpen = (): boolean => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "false"
  } catch {
    return true
  }
}

const writeStoredOpen = (open: boolean): void => {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(open))
  } catch {
    // localStorage unavailable (private mode, etc.) — the tree's state just won't persist.
  }
}

/** Whether the sidebar's Issues tree is open: open by default, then as the user left it. */
export const useSidebarIssuesOpen = () => {
  const [open, setOpen] = useState(true)

  useEffect(() => {
    // Synced post-mount, like useSidebarCollapsed: the server render has no access to localStorage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(readStoredOpen())
  }, [])

  const toggleOpen = () => {
    writeStoredOpen(!open)
    setOpen(!open)
  }

  return { open, toggleOpen }
}
