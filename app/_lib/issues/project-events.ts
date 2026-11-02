"use client"

import { useSyncExternalStore } from "react"

// Bumped whenever a project is created, saved or deleted, so lists elsewhere on the page (e.g. the
// sidebar's pinned projects) load again: like `issue-events`, for projects.
let version = 0
const listeners = new Set<() => void>()

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Tells every project listing on the page to load again. */
export const notifyProjectsChanged = () => {
  version++
  listeners.forEach((listener) => listener())
}

/** Changes after every `notifyProjectsChanged`. */
export const useProjectsVersion = () => useSyncExternalStore(subscribe, () => version, () => version)
