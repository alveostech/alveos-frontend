"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import type { KnowledgeSearchResult } from "./use-knowledge-search"
import type { KnowledgeItem } from "./types"

/**
 * The knowledge items closest in meaning to an issue, from the spaces the
 * current user reads (the API decides which), each with its matching passages.
 * Loaded again when the issue's title or description changes.
 */
export const useIssueRelatedKnowledge = (issueId: number, issueText: string) => {
  const [results, setResults] = useState<KnowledgeSearchResult[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setLoading(true)
        setError(false)
        return client.issues.listIssueRelatedKnowledge({ handler: { targetIssueId: issueId }, issueId })
      })
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }
        if (status !== 200) {
          setError(true)
          return
        }
        setResults(data.items.map((result) => ({ item: result as KnowledgeItem, snippets: result.snippets })))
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
    // issueText: refetch when what the issue says changes
  }, [issueId, issueText])

  return { results, loading, error }
}
