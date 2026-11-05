"use client"

import { useState } from "react"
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

  return {
    openReview,
    drawerProps: {
      open,
      onClose: close,
      source: target?.source ?? null,
      review: target?.review ?? null,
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
    },
  }
}
