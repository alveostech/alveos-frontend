"use client"

import { useEffect, useRef, useState } from "react"
import client from "@/sdk/client"
import type { TablePagination } from "@/app/_components/table/Table"
import { spaceHandler } from "./knowledge-api"
import { isIndexable, type KnowledgeItem, type KnowledgeSpace } from "./types"

// While an item on the page is being indexed, the page is fetched again this often, without the loading state
const INDEXING_POLL_MS = 5_000

export type KnowledgeItemsSorter = Parameters<typeof client.knowledge.listKnowledgeItems>[0]["sorter"]

type UseKnowledgeItemsOptions = {
  organizationId: number
  space: KnowledgeSpace | undefined
  folderId: number | null
  page: number
  sorter: KnowledgeItemsSorter
  /** Off while searching: the folder listing isn't shown then. */
  enabled: boolean
}

/**
 * One page of the items directly inside a folder (or the root) of a space.
 * Refreshes itself quietly while any of them is being indexed, so its status
 * chip clears once the worker is done.
 */
export const useKnowledgeItems = ({
  organizationId,
  space,
  folderId,
  page,
  sorter,
  enabled,
}: UseKnowledgeItemsOptions) => {
  const [items, setItems] = useState<KnowledgeItem[]>([])
  const [pagination, setPagination] = useState<TablePagination | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  // the next fetch is a poll: no loading state, and a failure keeps what's shown
  const pollingRef = useRef(false)

  const departmentId = space?.departmentId
  const projectId = space?.projectId

  useEffect(() => {
    if (!enabled || departmentId === undefined || projectId === undefined) {
      return
    }

    let cancelled = false
    const polling = pollingRef.current
    pollingRef.current = false

    void Promise.resolve()
      .then(() => {
        if (!polling) {
          setLoading(true)
          setError(false)
        }
        return client.knowledge.listKnowledgeItems({
          handler: spaceHandler(organizationId, { departmentId, projectId }),
          folderId,
          page,
          sorter,
        })
      })
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }
        if (status !== 200) {
          setError(!polling)
          return
        }
        setItems(data.items as KnowledgeItem[])
        setPagination(data.pagination)
      })
      .catch(() => {
        if (!cancelled && !polling) {
          setError(true)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [enabled, organizationId, departmentId, projectId, folderId, page, sorter, reloadKey])

  // being indexed, or a document's article draft being written
  const indexing = items.some((item) => (isIndexable(item) && item.indexStatus === "PENDING") || item.draftStatus === "PROCESSING")

  // re-armed by every fetch (new `items`), until nothing on the page is pending or processing
  useEffect(() => {
    if (!enabled || !indexing) {
      return
    }
    const timeout = setTimeout(() => {
      pollingRef.current = true
      setReloadKey((key) => key + 1)
    }, INDEXING_POLL_MS)
    return () => clearTimeout(timeout)
  }, [enabled, indexing, items])

  return {
    items,
    pagination,
    loading,
    error,
    reload: () => setReloadKey((key) => key + 1),
  }
}
