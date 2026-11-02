"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import type { SimilarIssue } from "./types"

// Waits for a pause in typing before looking for duplicates.
const DUPLICATES_DEBOUNCE_MS = 600
// A title shorter than this says too little to compare.
const MIN_TITLE_LENGTH = 4

/**
 * The department's issues most like this one (e.g. the same problem solved
 * before), that the user may see. Loaded again when the issue's text changes.
 * Empty for someone who sees the issue only through a share.
 */
export const useSimilarIssues = (issueId: number, issueText: string) => {
  const [items, setItems] = useState<SimilarIssue[]>([])

  useEffect(() => {
    let cancelled = false
    void client.issues
      .listSimilarIssues({ handler: { targetIssueId: issueId }, issueId })
      .then(({ status, data }) => {
        if (!cancelled && status === 200) {
          setItems(data.items)
        }
      })
      // a side list: it stays as it was if it can't load
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
    // issueText: refetch when what the issue says changes
  }, [issueId, issueText])

  return items
}

/** Possible duplicates of an issue being written in a department, once its title says enough. */
export const usePossibleDuplicates = (departmentId: number, title: string, description: string) => {
  const [items, setItems] = useState<SimilarIssue[]>([])
  const trimmedTitle = title.trim()
  const enabled = trimmedTitle.length >= MIN_TITLE_LENGTH

  useEffect(() => {
    if (!enabled) {
      return
    }
    let cancelled = false
    const timeout = setTimeout(() => {
      void client.issues
        .findSimilarIssues({ handler: { targetDepartmentId: departmentId }, title: trimmedTitle, description })
        .then(({ status, data }) => {
          if (!cancelled && status === 200) {
            setItems(data.items)
          }
        })
        .catch(() => undefined)
    }, DUPLICATES_DEBOUNCE_MS)
    return () => {
      cancelled = true
      clearTimeout(timeout)
    }
  }, [enabled, departmentId, trimmedTitle, description])

  return enabled ? items : []
}
