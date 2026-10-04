"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import type { TablePagination } from "@/app/_components/table/Table"
import type { KnowledgeItemsSorter } from "./use-knowledge-items"
import type { KnowledgeFolder, KnowledgeItem } from "./types"

// Waits for a pause in typing before calling the API.
const SEARCH_DEBOUNCE_MS = 300

type UseKnowledgeSearchOptions = {
  organizationId: number
  /** Already trimmed; empty means no search. */
  query: string
  page: number
  sorter: KnowledgeItemsSorter
}

/**
 * Searches folder names, item titles, article contents and website URLs across
 * every space the user reads in the organization (the API decides which).
 * Folders come whole, items one page at a time.
 */
export const useKnowledgeSearch = ({ organizationId, query, page, sorter }: UseKnowledgeSearchOptions) => {
  const [folders, setFolders] = useState<KnowledgeFolder[]>([])
  const [items, setItems] = useState<KnowledgeItem[]>([])
  const [pagination, setPagination] = useState<TablePagination | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!query) {
      return
    }

    let cancelled = false

    // loading from the first keystroke, not only once the debounce is over
    void Promise.resolve().then(() => {
      if (!cancelled) {
        setLoading(true)
        setError(false)
      }
    })

    const timeout = setTimeout(() => {
      void client.knowledge
        .searchKnowledge({ handler: { targetOrganizationId: organizationId }, q: query, page, sorter })
        .then(({ status, data }) => {
          if (cancelled) {
            return
          }
          if (status !== 200) {
            setError(true)
            return
          }
          setFolders(data.folders)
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
    }, SEARCH_DEBOUNCE_MS)

    return () => {
      cancelled = true
      clearTimeout(timeout)
    }
  }, [organizationId, query, page, sorter])

  return { folders, items, pagination, loading, error }
}
