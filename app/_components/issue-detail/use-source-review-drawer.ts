"use client"

import { useState } from "react"
import { fetchSourceReview } from "@/app/_lib/issues/fetch-source-review"
import type { ChangeDecision, IssueDetail, IssueSource, SourceReview } from "@/app/_lib/issues/types"
import type { useLocalIssue } from "@/app/_lib/issues/use-local-issue"

type LocalIssue = ReturnType<typeof useLocalIssue<IssueDetail | null>>

/**
 * Opens a source's review over an issue (its page or drawer), once the review
 * is loaded, and saves or applies it to the issue's local copy. Spread
 * `drawerProps` on a `SourceReviewDrawer`.
 */
export const useSourceReviewDrawer = (local: LocalIssue) => {
  // Kept after closing, so the drawer shows it while it slides out.
  const [target, setTarget] = useState<{ source: IssueSource, review: SourceReview } | null>(null)
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  const openReview = (source: IssueSource) => {
    if (local.issue) {
      void fetchSourceReview(local.issue, source).then((review) => {
        setTarget({ source, review })
        setOpen(true)
      })
    }
  }

  return {
    openReview,
    drawerProps: {
      open,
      onClose: close,
      source: target?.source ?? null,
      review: target?.review ?? null,
      issueTitle: local.issue?.title ?? "",
      draft: target ? local.drafts[target.source.id] : undefined,
      onSaveDraft: (decisions: ChangeDecision[]) => {
        if (target) {
          local.saveDraft(target.source.id, decisions)
        }
      },
      onApply: (decisions: ChangeDecision[]) => {
        if (target) {
          local.applyReview(target.source, decisions, target.review.durationSeconds !== null)
        }
        close()
      },
    },
  }
}
