import { useSyncExternalStore } from "react"
import type { BoardId, BoardLayout, CustomView, SegmentId } from "./views"

/*
 * Per-viewer preferences for the issues page: favourites, what was read in
 * Mentions, saved views, board layouts. Kept in this browser's localStorage —
 * they are conveniences, not shared data. Every read and write tolerates
 * storage being unavailable (private mode, blocked site data).
 */

export type IssuePrefs = {
  stars: number[]
  /** Issue id → when its latest mention was read (epoch ms). */
  seen: Record<number, number>
  customViews: CustomView[]
  layouts: Partial<Record<BoardId, BoardLayout>>
  /** View id → the segment last picked there. */
  segments: Record<string, SegmentId>
}

const STORAGE_KEY = "alveos.issues.prefs"

const DEFAULT_PREFS: IssuePrefs = {
  stars: [],
  seen: {},
  customViews: [],
  layouts: {},
  segments: {},
}

let prefs: IssuePrefs | null = null
const listeners = new Set<() => void>()

const load = (): IssuePrefs => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<IssuePrefs>) } : DEFAULT_PREFS
  } catch {
    return DEFAULT_PREFS
  }
}

const getSnapshot = () => {
  if (prefs === null) {
    prefs = load()
  }
  return prefs
}

const setPrefs = (update: (current: IssuePrefs) => IssuePrefs) => {
  prefs = update(getSnapshot())
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // Storage unavailable — the change still applies until the page reloads.
  }
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useIssuePrefs = () =>
  useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_PREFS)

export const prefsStore = {
  /** Returns whether the issue is now a favourite. */
  toggleStar: (id: number): boolean => {
    const starred = !getSnapshot().stars.includes(id)
    setPrefs((current) => ({
      ...current,
      stars: starred ? [...current.stars, id] : current.stars.filter((star) => star !== id),
    }))
    return starred
  },

  markSeen: (id: number) => {
    setPrefs((current) => ({ ...current, seen: { ...current.seen, [id]: Date.now() } }))
  },

  saveCustomView: (view: CustomView) => {
    setPrefs((current) => ({
      ...current,
      customViews: current.customViews.some((item) => item.id === view.id)
        ? current.customViews.map((item) => (item.id === view.id ? view : item))
        : [...current.customViews, view],
    }))
  },

  deleteCustomView: (id: string) => {
    setPrefs((current) => ({
      ...current,
      customViews: current.customViews.filter((view) => view.id !== id),
    }))
  },

  setLayout: (board: BoardId, layout: BoardLayout | undefined) => {
    setPrefs((current) => ({ ...current, layouts: { ...current.layouts, [board]: layout } }))
  },

  setSegment: (viewId: string, segment: SegmentId) => {
    setPrefs((current) => ({ ...current, segments: { ...current.segments, [viewId]: segment } }))
  },
}
