import { useSyncExternalStore } from "react"

const STORAGE_KEY = "alvyLauncherHidden"
const CHANGE_EVENT = "alvy-launcher-hidden-change"

// when storage is refused (e.g. a private window): hidden until the next reload
let hiddenInMemory = false

const read = () => {
  if (hiddenInMemory) {
    return true
  }
  try {
    return sessionStorage.getItem(STORAGE_KEY) === "1"
  } catch {
    return false
  }
}

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGE_EVENT, onChange)
  return () => window.removeEventListener(CHANGE_EVENT, onChange)
}

/**
 * Whether the person hid "Ask Alvy" in this tab: it comes back in a new tab. Hidden while rendering on the
 * server, so that it doesn't flash before the tab's choice is read.
 */
export const useLauncherHidden = () => {
  const hidden = useSyncExternalStore(subscribe, read, () => true)

  const hide = () => {
    hiddenInMemory = true
    try {
      sessionStorage.setItem(STORAGE_KEY, "1")
    } catch {
      // kept in memory only
    }
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }

  return { hidden, hide }
}
