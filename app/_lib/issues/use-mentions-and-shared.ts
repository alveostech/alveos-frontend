"use client"

import { useEffect, useState } from "react"
import { MOCK_INBOX_ITEMS } from "./mentions-mock"
import type { InboxItem } from "./types"

export type MentionsAndSharedData = {
  /** Newest first. */
  items: InboxItem[]
  /** When the data was read, for "… ago"; ms since the epoch. */
  now: number
}

/**
 * What mentioned the user or was shared with them. Reads mock data until the
 * API has it; loaded on the client like a real fetch.
 */
export const useMentionsAndShared = () => {
  const [data, setData] = useState<MentionsAndSharedData | null>(null)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve(MOCK_INBOX_ITEMS).then((items) => {
      if (!cancelled) {
        setData({ items, now: Date.now() })
      }
    })

    return () => {
      cancelled = true
    }
  }, [])

  return { data, loading: data === null }
}
