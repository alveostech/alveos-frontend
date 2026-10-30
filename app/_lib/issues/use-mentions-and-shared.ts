"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import type { IssueMentionSchema, MySharedIssueSchema } from "@/sdk/api"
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

// Shares and mentions are numbered apart: a share's id is negative, so it never matches a
// mention's. There's no "read" for a share yet, so it never shows as unread.
const toSharedItem = (share: MySharedIssueSchema): InboxItem => ({
  id: -share.id,
  kind: "shared",
  issue: { id: share.issue.id, title: share.issue.title, department: share.issue.department },
  actor: share.sharedBy?.name ?? "",
  at: String(share.creationTimestamp),
  read: true,
})

/**
 * What mentioned the user or was shared with them, newest first. `markRead` saves that the user opened some mentions; a failure only loses the save.
 */
export const useMentionsAndShared = () => {
  const [data, setData] = useState<MentionsAndSharedData | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false

    void Promise.all([
      client.issues.listMyMentions({ nItems: PAGE_SIZE }),
      client.issues.listMySharedIssues({ nItems: PAGE_SIZE }),
    ])
      .then(([mentions, shared]) =>
        mentions.status === 200 && shared.status === 200
          ? [...mentions.data.items.map(toInboxItem), ...shared.data.items.map(toSharedItem)]
          : null)
      .catch(() => null)
      .then((loaded) => {
        if (cancelled) {
          return
        }
        if (!loaded) {
          setError(true)
          return
        }
        const items = loaded.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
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
