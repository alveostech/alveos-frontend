"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import client from "@/sdk/client"
import type { IssueMentionSchema, MySharedIssueSchema } from "@/sdk/api"
import type { InboxItem } from "./types"

// One page of each list per scroll-to-load step.
const PAGE_SIZE = 50

export type MentionsAndSharedData = {
  /** Newest first. */
  items: InboxItem[]
  /** Unread mentions in all, loaded or not. */
  unreadCount: number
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

const byNewest = (a: InboxItem, b: InboxItem) => new Date(b.at).getTime() - new Date(a.at).getTime()

/** How far a list has loaded. */
type Pages = { page: number, totalPages: number }

const FIRST_PAGES: Pages = { page: 0, totalPages: 1 }

const hasNext = ({ page, totalPages }: Pages) => page < totalPages

/**
 * What mentioned the user or was shared with them, newest first. `loadMore` adds the next page of
 * each list, so an older page can slot rows in between those already shown. `markRead` saves that
 * the user opened some mentions; a failure only loses the save.
 */
export const useMentionsAndShared = () => {
  const [data, setData] = useState<MentionsAndSharedData | null>(null)
  const [error, setError] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const pages = useRef({ mentions: FIRST_PAGES, shared: FIRST_PAGES })
  const [hasMore, setHasMore] = useState(false)

  // Each list's next page, if it has one, added to what's loaded. `false` when it couldn't load.
  const loadNext = useCallback(async() => {
    const { mentions, shared } = pages.current
    const [mentionsPage, sharedPage] = await Promise.all([
      hasNext(mentions) ? client.issues.listMyMentions({ page: mentions.page + 1, nItems: PAGE_SIZE }) : null,
      hasNext(shared) ? client.issues.listMySharedIssues({ page: shared.page + 1, nItems: PAGE_SIZE }) : null,
    ])
    if ((mentionsPage && mentionsPage.status !== 200) || (sharedPage && sharedPage.status !== 200)) {
      return false
    }
    pages.current = {
      mentions: mentionsPage?.data.pagination ?? mentions,
      shared: sharedPage?.data.pagination ?? shared,
    }
    const added = [...(mentionsPage?.data.items.map(toInboxItem) ?? []), ...(sharedPage?.data.items.map(toSharedItem) ?? [])]
    setData((current) => {
      const known = new Set(current?.items.map((item) => item.id))
      return {
        items: [...(current?.items ?? []), ...added.filter((item) => !known.has(item.id))].sort(byNewest),
        unreadCount: mentionsPage?.data.unreadCount ?? current?.unreadCount ?? 0,
        now: current?.now ?? Date.now(),
      }
    })
    setHasMore(hasNext(pages.current.mentions) || hasNext(pages.current.shared))
    return true
  }, [])

  useEffect(() => {
    void loadNext().catch(() => false).then((loaded) => {
      if (!loaded) {
        setError(true)
      }
    })
  }, [loadNext])

  const loadMore = () => {
    if (loadingMore) {
      return
    }
    setLoadingMore(true)
    // A failed page stays unloaded: the list ends there until the next visit.
    void loadNext().catch(() => false).then((loaded) => {
      setLoadingMore(false)
      if (!loaded) {
        setHasMore(false)
      }
    })
  }

  const markRead = (mentionIds: number[]) => {
    if (mentionIds.length > 0) {
      void client.issues.markMentionsRead({ mentionIds }).catch(() => undefined)
    }
  }

  return { data, loading: data === null && !error, error, markRead, loadMore, hasMore, loadingMore }
}
