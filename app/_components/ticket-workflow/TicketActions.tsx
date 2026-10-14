"use client"

import { useState, type FormEvent } from "react"
import { useTranslations, type Messages } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Select } from "@/app/_components/input/Select"
import { Textarea } from "@/app/_components/input/Textarea"
import { OUTLINE_BUTTON } from "@/app/_components/issue-detail/styles"
import { issuesStore } from "@/app/_lib/issues/issues-store"
import { optionsFor } from "@/app/_lib/issues/ticket-engine"
import { WAIT_REASONS, type Issue, type TicketStage, type WaitReason } from "@/app/_lib/issues/types"
import type { TransitionOption } from "@/app/_lib/issues/workflow"
import { useTicketing } from "./use-ticketing"

type TicketActionsProps = {
  issue: Issue
  me: string
  now: number
  onOpenIssue: (id: number) => void
}

type MoveKey = keyof Messages["ticket"]["actions"]["move"]

/** Each move is named after what it does, not after the stage it leads to. */
const MOVE_KEYS: Partial<Record<`${TicketStage}>${TicketStage}`, MoveKey>> = {
  "new>triage": "startTriage",
  "triage>approval": "sendForApproval",
  "triage>in_progress": "startWork",
  "in_progress>waiting": "hold",
  "waiting>in_progress": "resume",
  "waiting>approval": "resubmit",
  "in_progress>resolved": "resolve",
  "resolved>in_progress": "reopen",
  "resolved>closed": "confirmClose",
}

const HOLD_REASONS = WAIT_REASONS.filter((reason) => reason !== "requester")

/**
 * The moves the workflow allows from the ticket's stage. The ones this person
 * can't make stay visible, disabled, with the reason spelled out. What the
 * stage itself means is said by whoever shows the progress, not here.
 */
export const TicketActions = ({ issue, me, now, onOpenIssue }: TicketActionsProps) => {
  const t = useTranslations("ticket.actions")
  const tBlocked = useTranslations("ticket.blocked")
  const tReason = useTranslations("ticket.waitReason")
  const { env, config } = useTicketing(now)
  const [dialog, setDialog] = useState<"waiting" | "resolved" | null>(null)
  const [reason, setReason] = useState<WaitReason>("customer")
  const [note, setNote] = useState("")
  const [category, setCategory] = useState("")
  const [showErrors, setShowErrors] = useState(false)

  const { stage } = issue.ticket
  const options = optionsFor(issue, me, env)
  const labelOf = (option: TransitionOption) => t(`move.${MOVE_KEYS[`${stage}>${option.to}`] ?? "startWork"}`)
  const formId = `ticket-${issue.id}-move`

  const run = (option: TransitionOption) => {
    if (option.to === "waiting" || option.to === "resolved") {
      setNote("")
      setCategory("")
      setReason("customer")
      setShowErrors(false)
      setDialog(option.to)
      return
    }
    issuesStore.transition(issue.id, option.to, me)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const result =
      dialog === "waiting"
        ? issuesStore.transition(issue.id, "waiting", me, { waitReason: reason, note })
        : issuesStore.transition(issue.id, "resolved", me, { note, closureCategory: category })
    if (result.ok) {
      setDialog(null)
    } else {
      setShowErrors(true)
    }
  }

  const blocked = options.filter((option) => option.blocked)
  if (options.length === 0 && stage !== "closed") {
    return null
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div role="group" aria-label={t("label")} className="flex flex-wrap items-center justify-end gap-2">
        {options.map((option, index) => (
          <Button
            key={option.to}
            size="sm"
            variant={index === 0 && !option.blocked ? "primary" : "secondary"}
            className={index === 0 && !option.blocked ? "" : OUTLINE_BUTTON}
            disabled={!!option.blocked}
            aria-describedby={option.blocked ? `${formId}-blocked-${option.to}` : undefined}
            onClick={() => run(option)}
          >
            {labelOf(option)}
          </Button>
        ))}
        {stage === "closed" && (
          <Button
            size="sm"
            variant="secondary"
            className={OUTLINE_BUTTON}
            onClick={() => {
              const followUp = issuesStore.createFollowUp(issue.id, me)
              if (followUp !== null) {
                onOpenIssue(followUp)
              }
            }}
          >
            {t("followUp")}
          </Button>
        )}
      </div>
      {blocked.length > 0 && (
        <ul className="flex flex-col items-end gap-0.5 text-xs text-zinc-500 dark:text-[#8b8b95]">
          {blocked.map((option) => (
            <li key={option.to} id={`${formId}-blocked-${option.to}`}>
              {t("blocked", { action: labelOf(option), reason: tBlocked(option.blocked ?? "actor") })}
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={dialog !== null}
        onClose={() => setDialog(null)}
        size="sm"
        title={dialog === "resolved" ? t("resolveTitle", { id: issue.id }) : t("holdTitle", { id: issue.id })}
        description={dialog === "resolved" ? t("resolveDescription") : t("holdDescription")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>
              {t("cancel")}
            </Button>
            <Button type="submit" form={formId}>
              {dialog === "resolved" ? t("move.resolve") : t("move.hold")}
            </Button>
          </>
        }
      >
        <form id={formId} noValidate onSubmit={submit} className="flex flex-col gap-4">
          {dialog === "waiting" && (
            <Select
              id={`${formId}-reason`}
              label={t("reason")}
              required
              value={reason}
              onChange={(value) => setReason(value as WaitReason)}
              options={HOLD_REASONS.map((item) => ({ value: item, label: tReason(item) }))}
            />
          )}
          {dialog === "resolved" && (
            <Select
              id={`${formId}-category`}
              label={t("closureCategory")}
              required
              value={category}
              onChange={setCategory}
              options={config.closureCategories.map((item) => ({ value: item, label: item }))}
              error={showErrors && !category ? t("closureCategoryRequired") : undefined}
            />
          )}
          <Textarea
            id={`${formId}-note`}
            label={dialog === "resolved" ? t("resolutionNote") : t("note")}
            required={dialog === "resolved"}
            rows={3}
            maxLength={500}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            error={showErrors && dialog === "resolved" && !note.trim() ? t("resolutionNoteRequired") : undefined}
          />
        </form>
      </Modal>
    </div>
  )
}
