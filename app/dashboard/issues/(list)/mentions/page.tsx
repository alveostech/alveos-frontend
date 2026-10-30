"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { FilterTabs } from "@/app/_components/filter-tabs/FilterTabs"
import { InboxList } from "@/app/_components/inbox-list/InboxList"
import { IssueQuickViewPanel } from "@/app/_components/issue-detail/IssueQuickViewPanel"
import { UrlIssueDrawer } from "@/app/_components/issue-detail/UrlIssueDrawer"
import { ScrollSentinel } from "@/app/_components/scroll-sentinel/ScrollSentinel"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { useMediaQuery } from "@/app/_hooks/use-media-query"
import { MENTIONS_FILTERS, useMentionsQueryState } from "@/app/_hooks/use-mentions-query-state"
import type { InboxItem } from "@/app/_lib/issues/types"
import { useMentionsAndShared } from "@/app/_lib/issues/use-mentions-and-shared"

const PANEL_ID = "mentions-list"

// Mentions of the user and issues shared with them, as a split view: the list
// on the left, the selected item's issue on the right. On narrow screens the
// issue opens in the drawer instead. Opening a mention marks it read.
const MentionsAndSharedPage = () => {
  const t = useTranslations("issues.mentions")
  const { data, loading, error, markRead, loadMore, hasMore, loadingMore } = useMentionsAndShared()
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const [{ show, item: selectedId }, setQueryState] = useMentionsQueryState()
  const { openIssue } = useIssueDrawerQueryState()
  const split = useMediaQuery("(min-width: 1024px)")
  // Opened in this session, on top of what the data says was read.
  const [readIds, setReadIds] = useState<ReadonlySet<number>>(new Set())

  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
  }

  if (!data) {
    return showLoadingSkeleton ? <Skeleton count={5} /> : null
  }

  const shown = data.items.filter((item) => show === "all" || (show === "mentions" ? item.kind === "mention" : item.kind === "shared"))
  const selected = data.items.find((item) => item.id === selectedId) ?? null
  // Shares have no read state, so only mentions count; the API's total covers those not loaded yet.
  const openedUnread = data.items.filter((item) => item.kind === "mention" && !item.read && readIds.has(item.id)).length
  const unreadCount = (kind?: InboxItem["kind"]) => (kind === "shared" ? 0 : data.unreadCount - openedUnread)

  const select = (item: InboxItem) => {
    if (item.kind === "mention" && !item.read && !readIds.has(item.id)) {
      markRead([item.id])
    }
    setReadIds((current) => new Set(current).add(item.id))
    setQueryState({ item: item.id })
    if (!split) {
      openIssue(item.issue.id)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden rounded-xl border border-black/8 bg-white dark:border-white/[.145] dark:bg-black">
      <div className="flex w-full min-w-0 flex-col lg:w-96 lg:shrink-0 lg:border-r lg:border-black/8 lg:dark:border-white/[.145]">
        <FilterTabs
          label={t("filtersLabel")}
          size="sm"
          controls={PANEL_ID}
          value={show}
          onChange={(next) => setQueryState({ show: next })}
          items={MENTIONS_FILTERS.map((value) => {
            const count = unreadCount(value === "all" ? undefined : value === "mentions" ? "mention" : "shared")
            return { value, label: t(`filters.${value}`), count: count > 0 ? count : undefined }
          })}
          className="shrink-0 border-b border-black/8 px-4 dark:border-white/[.145]"
        />
        <div id={PANEL_ID} role="tabpanel" className="min-h-0 flex-1 overflow-y-auto">
          <InboxList
            label={t("label")}
            items={shown}
            selectedId={split ? selectedId : null}
            readIds={readIds}
            onSelect={select}
            now={data.now}
          />
          <ScrollSentinel loading={loadingMore} hasMore={hasMore} onLoadMore={loadMore} />
        </div>
      </div>

      {split && (
        <div className="min-w-0 flex-1">
          {selected ? (
            <IssueQuickViewPanel
              key={selected.id}
              issueId={selected.issue.id}
              highlightEntryId={selected.kind === "mention" ? selected.entryId : undefined}
            />
          ) : (
            <p className="flex h-full items-center justify-center p-6 text-sm text-zinc-500 dark:text-zinc-400">{t("pickOne")}</p>
          )}
        </div>
      )}

      {!split && <UrlIssueDrawer />}
    </div>
  )
}

export default MentionsAndSharedPage
