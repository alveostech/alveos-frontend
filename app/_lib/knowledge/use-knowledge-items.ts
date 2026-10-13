"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import type { TablePagination } from "@/app/_components/table/Table"
import { spaceHandler } from "./knowledge-api"
import type { KnowledgeItem, KnowledgeSpace } from "./types"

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

/** One page of the items directly inside a folder (or the root) of a space. */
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

  const departmentId = space?.departmentId
  const hasSpace = space !== undefined

  useEffect(() => {
    if (!enabled || !hasSpace || departmentId === undefined) {
      return
    }

    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setLoading(true)
        setError(false)
        return client.knowledge.listKnowledgeItems({
          handler: spaceHandler(organizationId, { departmentId }),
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
          setError(true)
          return
        }
        setItems(data.items as KnowledgeItem[])
        setPagination(data.pagination)
      })
      .catch(() => {
        if (!cancelled) {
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
  }, [enabled, hasSpace, organizationId, departmentId, folderId, page, sorter, reloadKey])

  return {
    items,
    pagination,
    loading,
    error,
    reload: () => setReloadKey((key) => key + 1),
  }
}
