"use client"

import { useState } from "react"
import { fetchSourceFileUrl } from "@/app/_lib/issues/issue-sources"
import type { ChangeDecision, IssueDetail, IssueSource, SourceReview } from "@/app/_lib/issues/types"
import type { useIssueSources } from "@/app/_lib/issues/use-issue-sources"

type IssueSources = ReturnType<typeof useIssueSources>

/**
 * Opens a source's review over an issue (its page or drawer), once the review is loaded, and saves
 * or applies it through the API. Spread `drawerProps` on a `SourceReviewDrawer`.
 */
export const useSourceReviewDrawer = (issue: IssueDetail | null, sources: IssueSources) => {
  // Kept after closing, so the drawer shows it while it slides out.
  const [target, setTarget] = useState<{ source: IssueSource, review: SourceReview } | null>(null)
  const [open, setOpen] = useState(false)
  const [applying, setApplying] = useState(false)
  const [applyFailed, setApplyFailed] = useState(false)
  const close = () => setOpen(false)

  const openReview = (source: IssueSource) => {
    // no review to show: the file a New issue was filled in from downloads as it is; a recording opens with its transcript
    if (source.state === "processed" && !source.reviewed && source.kind !== "recording") {
      if (issue) {
        void fetchSourceFileUrl(issue.id, source.attachmentId).then((url) => {
          if (url) {
            window.location.assign(url)
          }
        })
      }
      return
    }
    void sources.loadReview(source.id).then((review) => {
      if (review) {
        setTarget({ source, review })
        setApplyFailed(false)
        setOpen(true)
      }
    })
  }

  const apply = async(decisions: ChangeDecision[]) => {
    if (!target) {
      return
    }
    setApplying(true)
    setApplyFailed(false)
    const applied = await sources.apply(target.source.id, decisions)
    setApplying(false)
    if (applied) {
      close()
    } else {
      setApplyFailed(true)
    }
  }

  /** Names the speakers of the open source's recording, then shows its review with the new names. */
  const nameSpeakers = async(names: { label: string, name: string | null }[]) => {
    if (!target) {
      return false
    }
    const review = await sources.nameSpeakers(target.source.id, names)
    if (review) {
      setTarget((current) => current && current.source.id === target.source.id ? { ...current, review } : current)
    }
    return review !== null
  }

  return {
    openReview,
    drawerProps: {
      open,
      onClose: close,
      source: target?.source ?? null,
      review: target?.review ?? null,
      issueId: issue?.id ?? null,
      issueTitle: issue?.title ?? "",
      draft: target?.review.draft ?? undefined,
      applying,
      applyFailed,
      onSaveDraft: (decisions: ChangeDecision[]) => {
        if (target) {
          void sources.saveDraft(target.source.id, decisions)
        }
      },
      onApply: (decisions: ChangeDecision[]) => void apply(decisions),
      onNameSpeakers: nameSpeakers,
    },
  }
}
