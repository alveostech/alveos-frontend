import { useEffect } from "react"

/**
 * While `dirty`, closing or reloading the tab asks first: the browser shows its own "Leave site?" prompt
 * (its text can't be set). In-app navigation isn't covered: Next has no way to hold a route change.
 */
export const useUnsavedChanges = (dirty: boolean) => {
  useEffect(() => {
    if (!dirty) {
      return
    }
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }
    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [dirty])
}
