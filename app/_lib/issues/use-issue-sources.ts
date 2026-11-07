"use client"

import { useEffect, useState } from "react"
import type { IssueSourceSchema } from "@/sdk/api"
import { notifyIssuesChanged } from "./issue-events"
import {
  applyIssueSource,
  createIssueSource,
  fetchIssueSources,
  loadSourceReview,
  nameIssueSourceSpeakers,
  retryIssueSource,
  saveIssueSourceDraft,
  toIssueSource,
} from "./issue-sources"
import type { ChangeDecision, IssueDetail, IssueSource } from "./types"

// while a source is reviewed in the background, its state is checked this often
const POLL_MS = 3000

/**
 * An issue's sources, from the API: attaching files makes them sources reviewed in the background
 * (checked again until each is done), then a review is opened, saved for later or applied.
 * `onApplied` hears when a review changed the issue, to load it again.
 */
export const useIssueSources = (issue: IssueDetail | null, onApplied: () => void) => {
  const issueId = issue?.id ?? null
  const [loaded, setLoaded] = useState<{ issueId: number, sources: IssueSourceSchema[] } | null>(null)
  const [version, setVersion] = useState(0)
  /** How many of the last files attached were refused (type, size, or the upload failed). */
  const [refused, setRefused] = useState(0)

  const sources = loaded?.issueId === issueId ? loaded.sources : []
  const processing = sources.some((source) => source.status === "PROCESSING")

  useEffect(() => {
    if (issueId === null) {
      return
    }
    let cancelled = false
    const load = () => void fetchIssueSources(issueId).then((fetched) => {
      if (!cancelled && fetched) {
        setLoaded({ issueId, sources: fetched })
      }
    })
    // right away, then again while one is still being reviewed
    load()
    const interval = processing ? setInterval(load, POLL_MS) : undefined
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [issueId, processing, version])

  const reload = () => setVersion((current) => current + 1)

  const replace = (updated: IssueSourceSchema) =>
    setLoaded((current) => current && { ...current, sources: current.sources.map((source) => (source.id === updated.id ? updated : source)) })

  const find = (sourceId: number) => sources.find((source) => source.id === sourceId)

  const attach = async(files: File[]) => {
    if (issueId === null) {
      return
    }
    setRefused(0)
    const created = await Promise.all(files.map((file) => createIssueSource(issueId, file)))
    setRefused(created.filter((source) => source === null).length)
    reload()
  }

  /** The review of one of the issue's sources, for the drawer; `null` when it has none yet. */
  const loadReview = async(sourceId: number) => {
    const source = find(sourceId)
    return source && issue ? loadSourceReview(issue, source) : null
  }

  const saveDraft = async(sourceId: number, decisions: ChangeDecision[]) => {
    if (issueId === null) {
      return false
    }
    const saved = await saveIssueSourceDraft({ issueId, sourceId }, decisions)
    if (saved) {
      replace(saved)
    }
    return saved !== null
  }

  /** Applies the accepted changes, all or none; `false` when the issue refused one, or someone applied it first. */
  const apply = async(sourceId: number, decisions: ChangeDecision[]) => {
    if (issueId === null) {
      return false
    }
    const applied = await applyIssueSource({ issueId, sourceId }, decisions)
    reload()
    if (applied) {
      onApplied()
      notifyIssuesChanged()
    }
    return applied !== null
  }

  const retry = async(sourceId: number) => {
    if (issueId !== null && await retryIssueSource({ issueId, sourceId })) {
      reload()
    }
  }

  /** Names the speakers of a source's recording; its review as it then shows, or `null` when the API refused. */
  const nameSpeakers = async(sourceId: number, names: { label: string, name: string | null }[]) => {
    if (issueId === null || !issue) {
      return null
    }
    const saved = await nameIssueSourceSpeakers({ issueId, sourceId }, names)
    if (!saved) {
      return null
    }
    replace(saved)
    return loadSourceReview(issue, saved)
  }

  return {
    /** Oldest first, as the issue's list shows them. */
    sources: sources.map(toIssueSource) as IssueSource[],
    /** Whether the issue's sources came in at least once. */
    loaded: issueId !== null && loaded?.issueId === issueId,
    refused,
    attach,
    loadReview,
    saveDraft,
    apply,
    retry,
    nameSpeakers,
  }
}
