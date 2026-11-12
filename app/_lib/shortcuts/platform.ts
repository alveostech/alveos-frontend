import { useSyncExternalStore } from "react"

// The platform never changes while the page is open, so there is nothing to
// subscribe to — this only defers the check to the client, where `navigator`
// exists, without a hydration mismatch.
const subscribeToPlatform = () => () => {}
const readIsMac = () => /Mac|iPhone|iPad|iPod/.test(navigator.userAgent)
const readIsMacOnServer = () => false

/** Whether shortcuts are written with ⌘ (Apple) or Ctrl (everyone else). */
export const useIsMac = () => useSyncExternalStore(subscribeToPlatform, readIsMac, readIsMacOnServer)
