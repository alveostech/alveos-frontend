import { useSyncExternalStore } from "react"

/** "Customer Success" → "customer-success" — a default for a public page address. */
export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

// The host only exists in the browser: read it there without a hydration mismatch.
const subscribeToHost = () => () => {}
const readHost = () => window.location.host
const readHostOnServer = () => ""

/** The app's host, e.g. "acme.alveos.ai"; empty while rendering on the server. */
export const useHost = () => useSyncExternalStore(subscribeToHost, readHost, readHostOnServer)
