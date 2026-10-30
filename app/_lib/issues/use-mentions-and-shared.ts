"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import type { IssueMentionSchema } from "@/sdk/api"
import { MOCK_INBOX_ITEMS } from "./mentions-mock"
import type { InboxItem } from "./types"

// TODO: older mentions as the list scrolls; for now, the newest ones
const PAGE_SIZE = 50

export type MentionsAndSharedData = {
  /** Newest first. */
  items: InboxItem[]
  /** When the data was read, for "… ago"; ms since the epoch. */
  now: number
}

const toInboxItem = (mention: IssueMentionSchema): InboxItem => ({
  id: mention.id,
  kind: "mention",
  issue: { id: mention.issue.id, title: mention.issue.title, department: mention.issue.department },
  actor: mention.message.author?.name ?? "",
  at: String(mention.creationTimestamp),
  read: mention.readTimestamp !== null,
  entryId: mention.message.id,
  excerpt: mention.message.excerpt,
})

// TODO(phase 6): issues shared with the user, once the API has sharing. Negative ids keep the
// mock apart from the API's mentions.
const MOCK_SHARED: InboxItem[] = MOCK_INBOX_ITEMS
  .filter((item) => item.kind === "shared")
  .map((item) => ({ ...item, id: -item.id }))

/**
 * What mentioned the user (from the API) or was shared with them (mock until phase 6), newest
 * first. `markRead` saves that the user opened some mentions; a failure only loses the save.
 */
export const useMentionsAndShared = () => {
  const [data, setData] = useState<MentionsAndSharedData | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false

    void client.issues.listMyMentions({ nItems: PAGE_SIZE })
      .then(({ status, data: page }) => (status === 200 ? page.items.map(toInboxItem) : null))
      .catch(() => null)
      .then((mentions) => {
        if (cancelled) {
          return
        }
        if (!mentions) {
          setError(true)
          return
        }
        const items = [...mentions, ...MOCK_SHARED].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
        setData({ items, now: Date.now() })
      })

    return () => {
      cancelled = true
    }
  }, [])

  const markRead = (mentionIds: number[]) => {
    if (mentionIds.length > 0) {
      void client.issues.markMentionsRead({ mentionIds }).catch(() => undefined)
    }
  }

  return { data, loading: data === null && !error, error, markRead }
}
