import { useCallback, useEffect, useState, useSyncExternalStore } from "react"
import { useSession } from "@/app/_providers/session-provider"

type AlvyPanelOptions = {
  /** Where the choice is kept, per user. */
  storageName: string
  /** The widths at which the panel floats over the page: must match its `max-*` classes. */
  narrowQuery: string
}

const readStored = (key: string): boolean => {
  try {
    return window.localStorage.getItem(key) !== "false"
  } catch {
    return true
  }
}

const writeStored = (key: string, open: boolean): void => {
  try {
    window.localStorage.setItem(key, String(open))
  } catch {
    // localStorage unavailable (private mode, etc.) — the choice just won't persist.
  }
}

/**
 * Whether a side panel of the Alvy page is open. On wide screens the choice is remembered, in this
 * browser. On narrow ones the panel covers the page, so it always starts closed and `dismiss` closes it.
 */
export const useAlvyPanel = ({ storageName, narrowQuery }: AlvyPanelOptions) => {
  const { user } = useSession()
  const storageKey = user ? `${storageName}:${user.id}` : null
  const subscribe = useCallback((onChange: () => void) => {
    const query = window.matchMedia(narrowQuery)
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
  }, [narrowQuery])
  const isNarrow = useSyncExternalStore(subscribe, () => window.matchMedia(narrowQuery).matches, () => false)
  const [wideOpen, setWideOpen] = useState(true)
  const [narrowOpen, setNarrowOpen] = useState(false)

  useEffect(() => {
    if (storageKey !== null) {
      // Synced post-mount: the server render has no access to localStorage.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWideOpen(readStored(storageKey))
    }
  }, [storageKey])

  const toggle = () => {
    if (isNarrow) {
      setNarrowOpen((current) => !current)
      return
    }
    setWideOpen(!wideOpen)
    if (storageKey !== null) {
      writeStored(storageKey, !wideOpen)
    }
  }

  return { open: isNarrow ? narrowOpen : wideOpen, toggle, dismiss: () => setNarrowOpen(false) }
}
