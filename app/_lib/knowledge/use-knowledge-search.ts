"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import type { TablePagination } from "@/app/_components/table/Table"
import type { KnowledgeItemsSorter } from "./use-knowledge-items"
import type { KnowledgeFolder, KnowledgeItem, KnowledgeSnippet } from "./types"

// Waits for a pause in typing before calling the API.
const SEARCH_DEBOUNCE_MS = 300

type UseKnowledgeSearchOptions = {
  organizationId: number
  /** Already trimmed; empty means no search. */
  query: string
  page: number
  /** Unset: best matches first. */
  sorter: KnowledgeItemsSorter
}

/** A matching item, with the passages that matched by meaning (none for a match on words only). */
export type KnowledgeSearchResult = { item: KnowledgeItem, snippets: KnowledgeSnippet[] }

/**
 * Searches every space the user reads in the organization (the API decides
 * which): folder names, and items by meaning (their indexed passages) and by
 * words (titles, article contents, website URLs). Folders come whole, items
 * one page at a time, best matches first unless sorted.
 */
export const useKnowledgeSearch = ({ organizationId, query, page, sorter }: UseKnowledgeSearchOptions) => {
  const [folders, setFolders] = useState<KnowledgeFolder[]>([])
  const [results, setResults] = useState<KnowledgeSearchResult[]>([])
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
        .semanticSearchKnowledge({ handler: { targetOrganizationId: organizationId }, q: query, page, sorter })
        .then(({ status, data }) => {
          if (cancelled) {
            return
          }
          if (status !== 200) {
            setError(true)
            return
          }
          setFolders(data.folders)
          // the score only sets the order, which the API already applied
          setResults(data.items.map((result) => ({ item: result as KnowledgeItem, snippets: result.snippets })))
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

  return { folders, results, pagination, loading, error }
}
