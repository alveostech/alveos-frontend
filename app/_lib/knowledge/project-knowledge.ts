"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import type { KnowledgeItem } from "./types"

type ProjectKnowledgeResponse = Awaited<ReturnType<typeof client.projects.listProjectKnowledge>>["data"]

/** A knowledge item a project links, with the department whose space holds it (`null`: the organization's). */
export type ProjectKnowledgeLink = { item: KnowledgeItem, department: { id: number, name: string } | null }

/** What to link or write for a project, from its recent issues. */
export type ProjectKnowledgeSuggestion = Awaited<ReturnType<typeof client.projects.listProjectKnowledgeSuggestions>>["data"]["items"][number]

const toLinks = (data: ProjectKnowledgeResponse) => ({
  links: data.items.map(({ item, department }) => ({ item: item as KnowledgeItem, department })),
  hiddenCount: data.hiddenCount,
})

/**
 * The knowledge a project links, as the user sees it: the items of the spaces
 * they read, and how many others are linked (a link never grants access).
 * `link`/`unlink` (project admins) resolve to whether they worked.
 */
export const useProjectKnowledge = (projectId: number) => {
  const [state, setState] = useState<{ projectId: number, links: ProjectKnowledgeLink[], hiddenCount: number } | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    void client.projects
      .listProjectKnowledge({ handler: { targetProjectId: projectId } })
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }
        if (status !== 200) {
          setError(true)
          return
        }
        setState({ projectId, ...toLinks(data) })
      })
      .catch(() => {
        if (!cancelled) {
          setError(true)
        }
      })
    return () => {
      cancelled = true
    }
  }, [projectId])

  const apply = async(call: Promise<{ status: number, data: ProjectKnowledgeResponse | { message: string } }>) => {
    try {
      const { status, data } = await call
      if (status !== 200 || !("items" in data)) {
        return false
      }
      setState({ projectId, ...toLinks(data) })
      return true
    } catch {
      return false
    }
  }

  const current = state?.projectId === projectId ? state : null
  return {
    links: current?.links ?? [],
    hiddenCount: current?.hiddenCount ?? 0,
    loading: current === null && !error,
    error,
    link: (itemId: number) => apply(client.projects.linkProjectKnowledgeItem({ handler: { targetProjectId: projectId }, itemId })),
    unlink: (itemId: number) => apply(client.projects.unlinkProjectKnowledgeItem({ handler: { targetProjectId: projectId }, itemId })),
  }
}

/** What a project's knowledge is missing, for its admins; loaded again when `version` changes (e.g. after a link). */
export const useProjectKnowledgeSuggestions = (projectId: number, version: number) => {
  const [items, setItems] = useState<ProjectKnowledgeSuggestion[]>([])

  useEffect(() => {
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
  }, [projectId, version])

  return items
}
