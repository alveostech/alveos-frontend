"use client"

import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Drawer } from "@/app/_components/dialog/Drawer"
import { formatTimestamp } from "@/app/_lib/issues/timestamp"
import type { ChangeDecision, IssueSource, SourceReview } from "@/app/_lib/issues/types"
import { AppliedChangeItem, ProposedChangeItem } from "./ProposedChangeItem"
import { SourceTranscript } from "./SourceTranscript"

const SECOND = 1000

type SourceReviewDrawerProps = {
  open: boolean
  onClose: () => void
  source: IssueSource | null
  review: SourceReview | null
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
}

/**
 * Reviews what processing a source proposes, item by item: accept, edit or
 * reject each change, then apply the accepted ones. A processed source opens
 * read-only, with its summary, transcript and the changes it applied.
 */
export const SourceReviewDrawer = ({
  open,
  onClose,
  source,
  review,
  issueTitle,
  draft,
  onSaveDraft,
  onApply,
  applying = false,
  applyFailed = false,
}: SourceReviewDrawerProps) => {
  const t = useTranslations("sourceReview")
  const [decisions, setDecisions] = useState<ChangeDecision[]>([])
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)

  // Starts over on each opening: the drawer stays mounted between them.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open && review) {
      setDecisions(draft ?? review.changes.map((change) => ({ change, accepted: true })))
      setTime(0)
      setPlaying(false)
    }
  }

  const duration = review?.durationSeconds ?? null

  // Keeps time while "playing", up to the end.
  useEffect(() => {
    if (!playing || duration === null) {
      return
    }
    const interval = setInterval(() => {
      setTime((current) => {
        if (current + 1 >= duration) {
          setPlaying(false)
          return duration
        }
        return current + 1
      })
    }, SECOND)
    return () => clearInterval(interval)
  }, [playing, duration])

  const readOnly = source?.state === "processed"
  const acceptedCount = decisions.filter((decision) => decision.accepted).length
  const rejectedCount = decisions.length - acceptedCount

  const seek = (at: number) => setTime(at)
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
      review={review}
      time={time}
      playing={playing}
      onTogglePlay={() => setPlaying((current) => !current)}
      onSeek={seek}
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
      {review && (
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
                    <AppliedChangeItem key={change.id} change={change} timed={duration !== null} onSeek={seek} />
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
                    timed={duration !== null}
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
