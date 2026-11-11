"use client"

import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Drawer } from "@/app/_components/dialog/Drawer"
import { fetchSourceFileUrl } from "@/app/_lib/issues/issue-sources"
import { formatTimestamp } from "@/app/_lib/issues/timestamp"
import type { ChangeDecision, IssueSource, SourceReview } from "@/app/_lib/issues/types"
import { AppliedChangeItem, ProposedChangeItem } from "./ProposedChangeItem"
import { SourceTranscript } from "./SourceTranscript"

type SourceReviewDrawerProps = {
  open: boolean
  onClose: () => void
  source: IssueSource | null
  review: SourceReview | null
  /** The issue the source is on: its recording plays through it. */
  issueId: number | null
  /** The issue the source is on, named under the title. */
  issueTitle: string
  /** A review saved for later, to pick up where it was left. */
  draft?: ChangeDecision[]
  /** "Save for later": keeps the decisions without applying anything. */
  onSaveDraft: (decisions: ChangeDecision[]) => void
  /** Applies the accepted changes; the parent closes the drawer once they are. */
  onApply: (decisions: ChangeDecision[]) => void
  /** The accepted changes are being applied. */
  applying?: boolean
  /** The last apply was refused: nothing was applied. */
  applyFailed?: boolean
  /** Names the speakers of the source's recording; whether they were saved. */
  onNameSpeakers?: (names: { label: string, name: string | null }[]) => Promise<boolean>
}

/**
 * Reviews what processing a source proposes, item by item: accept, edit or
 * reject each change, then apply the accepted ones. A processed source opens
 * read-only, with its summary, transcript and the changes it applied; one processed
 * without a review (the file a New issue was filled in from) only with its recording and transcript.
 */
export const SourceReviewDrawer = ({
  open,
  onClose,
  source,
  review,
  issueId,
  issueTitle,
  draft,
  onSaveDraft,
  onApply,
  applying = false,
  applyFailed = false,
  onNameSpeakers,
}: SourceReviewDrawerProps) => {
  const t = useTranslations("sourceReview")
  const [decisions, setDecisions] = useState<ChangeDecision[]>([])
  // a recording plays from a URL the API signs for a few minutes, asked for on each opening
  const [recordingUrl, setRecordingUrl] = useState<{ attachmentId: number, url: string } | null>(null)
  const attachmentId = review?.recording?.attachmentId ?? null
  const url = recordingUrl?.attachmentId === attachmentId ? recordingUrl?.url : undefined
  const duration = review?.durationSeconds ?? null
  // each opening mounts a new player: it starts over, from the beginning
  const [openings, setOpenings] = useState(0)

  // Starts over on each opening: the drawer stays mounted between them.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open && review) {
      setDecisions(draft ?? review.changes.map((change) => ({ change, accepted: true })))
      setOpenings((current) => current + 1)
    }
  }

  useEffect(() => {
    if (!open || issueId === null || attachmentId === null) {
      return
    }
    let cancelled = false
    void fetchSourceFileUrl(issueId, attachmentId).then((fetched) => {
      if (!cancelled && fetched) {
        setRecordingUrl({ attachmentId, url: fetched })
      }
    })
    return () => {
      cancelled = true
    }
  }, [open, issueId, attachmentId])

  const readOnly = source?.state === "processed"
  // the file a New issue was filled in from: only its recording and transcript, no changes
  const unreviewed = source?.state === "processed" && !source.reviewed
  const acceptedCount = decisions.filter((decision) => decision.accepted).length
  const rejectedCount = decisions.length - acceptedCount

  // the API's changes don't say the moment of the recording they come from yet: none is timed, so none seeks
  const seek = () => {}
  const updateDecision = (index: number, decision: ChangeDecision) =>
    setDecisions((current) => current.map((item, itemIndex) => (itemIndex === index ? decision : item)))

  const description =
    source &&
    review &&
    t.rich(duration === null ? "meta" : "metaTimed", {
      format: review.format,
      duration: duration === null ? "" : formatTimestamp(duration),
      name: source.uploadedBy,
      issue: issueTitle,
      i: (chunks) => <i>{chunks}</i>,
    })

  const transcript = review && (
    <SourceTranscript
      key={openings}
      review={review}
      fileName={source?.title ?? ""}
      url={open ? url : undefined}
      onNameSpeakers={onNameSpeakers}
    />
  )

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="lg"
      title={source ? (readOnly ? source.title : t("title", { source: source.title })) : ""}
      description={description}
      footer={
        !readOnly &&
        source && (
          <div className="flex w-full flex-wrap items-center gap-2">
            {applyFailed ? (
              <p role="alert" className="mr-auto text-xs text-red-700 dark:text-red-400">{t("applyFailed")}</p>
            ) : (
              <p className="mr-auto text-xs text-zinc-500 dark:text-zinc-400">
                {t("footerSummary", { accepted: acceptedCount, rejected: rejectedCount, source: source.title })}
              </p>
            )}
            <Button
              variant="secondary"
              onClick={() => {
                onSaveDraft(decisions)
                onClose()
              }}
            >
              {t("saveForLater")}
            </Button>
            <Button loading={applying} onClick={() => onApply(decisions)}>{t("apply", { count: acceptedCount })}</Button>
          </div>
        )
      }
    >
      {review && unreviewed && transcript}
      {review && !unreviewed && (
        <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <aside aria-label={t("sourceLabel")} className="rounded-lg bg-zinc-50 p-4 lg:self-start dark:bg-white/[.03]">
            {transcript}
          </aside>
          {source?.state === "processed" ? (
            <section className="flex flex-col gap-2.5" aria-label={t("appliedLabel")}>
              <h3 className="text-sm font-semibold">{t("applied", { count: review.applied.length })}</h3>
              {review.applied.length === 0 ? (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("noneApplied")}</p>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {review.applied.map((change) => (
                    <AppliedChangeItem key={change.id} change={change} timed={false} onSeek={seek} />
                  ))}
                </ul>
              )}
            </section>
          ) : (
            <section className="flex flex-col gap-2.5" aria-label={t("changesLabel")}>
              <div className="flex items-center gap-2">
                <h3 className="flex-1 text-sm font-semibold">{t("proposed", { count: decisions.length })}</h3>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={rejectedCount === 0}
                  onClick={() => setDecisions((current) => current.map((decision) => ({ ...decision, accepted: true })))}
                >
                  {t("acceptAll")}
                </Button>
              </div>
              <ul className="flex flex-col gap-2.5">
                {decisions.map((decision, index) => (
                  <ProposedChangeItem
                    key={decision.change.id}
                    id={`source-review-change-${decision.change.id}`}
                    decision={decision}
                    options={review.options}
                    timed={false}
                    onChange={(next) => updateDecision(index, next)}
                    onSeek={seek}
                  />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </Drawer>
  )
}
