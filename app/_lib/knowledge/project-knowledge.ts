"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"

/** An article worth writing in a project's space: closed issues solved the same way, and the one to write it from. */
export type ProjectKnowledgeSuggestion = Awaited<ReturnType<typeof client.projects.listProjectKnowledgeSuggestions>>["data"]["items"][number]

/**
 * What a project's knowledge is missing, from its recent closed issues, for those who write its space
 * (`enabled`: not for an archived project). Loaded again when `version` changes (e.g. after a draft).
 */
export const useProjectKnowledgeSuggestions = (projectId: number, enabled: boolean, version = 0) => {
  const [items, setItems] = useState<ProjectKnowledgeSuggestion[]>([])

  useEffect(() => {
    if (!enabled) {
      return
    }
    let cancelled = false
    void client.projects
      .listProjectKnowledgeSuggestions({ handler: { targetProjectId: projectId } })
      .then(({ status, data }) => {
        if (!cancelled && status === 200) {
          setItems(data.items)
        }
      })
      // suggestions are extra: none if they can't load
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [projectId, enabled, version])

  return enabled ? items : []
}
