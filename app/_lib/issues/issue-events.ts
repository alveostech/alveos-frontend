"use client"

import { useSyncExternalStore } from "react"

// Bumped whenever issues change outside the view showing them, e.g. one created from a page
// header: listings depend on the version to load again.
let version = 0
const listeners = new Set<() => void>()

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Tells every issue listing on the page to load again. */
export const notifyIssuesChanged = () => {
  version++
  listeners.forEach((listener) => listener())
}

/** Changes after every `notifyIssuesChanged`. */
export const useIssuesVersion = () => useSyncExternalStore(subscribe, () => version, () => version)
