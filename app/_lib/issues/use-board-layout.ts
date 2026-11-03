"use client"

import { useEffect, useState } from "react"
import { useSession } from "@/app/_providers/session-provider"

type StoredLayout = { order: string[], hidden: string[] }

const DEFAULT_LAYOUT: StoredLayout = { order: [], hidden: [] }

const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === "string")

const readStoredLayout = (storageKey: string): StoredLayout => {
  try {
    const stored = JSON.parse(window.localStorage.getItem(storageKey) ?? "null") as Partial<StoredLayout> | null
    return stored && isStrings(stored.order) && isStrings(stored.hidden)
      ? { order: stored.order, hidden: stored.hidden }
      : DEFAULT_LAYOUT
  } catch {
    return DEFAULT_LAYOUT
  }
}

const writeStoredLayout = (storageKey: string, layout: StoredLayout): void => {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(layout))
  } catch {
    // localStorage unavailable (private mode, etc.) — the layout just won't persist.
  }
}

/**
 * Which of a board's columns show and in what order, each user's own in each organization.
 * Kept in this browser's localStorage until board layouts come from the API.
 */
export const useBoardLayout = <Column extends string>(board: string, columns: readonly Column[]) => {
  const { user, activeOrganizationId } = useSession()
  const [stored, setStored] = useState(DEFAULT_LAYOUT)
  const storageKey = user && activeOrganizationId !== null ? `boardLayout:${board}:${user.id}:${activeOrganizationId}` : null

  useEffect(() => {
    // Synced post-mount: the server render has no access to localStorage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStored(storageKey ? readStoredLayout(storageKey) : DEFAULT_LAYOUT)
  }, [storageKey])

  const save = (layout: StoredLayout) => {
    setStored(layout)
    if (storageKey) {
      writeStoredLayout(storageKey, layout)
    }
  }

  // Columns the stored layout doesn't know yet go last; ones that no longer exist drop out.
  const order = [
    ...stored.order.flatMap((id) => columns.find((column) => column === id) ?? []),
    ...columns.filter((column) => !stored.order.includes(column)),
  ]
  const hidden = stored.hidden.filter((id) => order.some((column) => column === id))
  const visible = order.filter((column) => !hidden.includes(column))

  return {
    order,
    hidden,
    // Never an empty board, whatever was stored.
    visible: visible.length > 0 ? visible : order,
    setLayout: (nextOrder: string[], nextHidden: string[]) => save({ order: nextOrder, hidden: nextHidden }),
    hide: (id: string) => save({ order, hidden: [...hidden, id] }),
    reset: () => save(DEFAULT_LAYOUT),
  }
}
