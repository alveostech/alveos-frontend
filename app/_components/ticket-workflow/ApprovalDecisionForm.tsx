"use client"

import { useState } from "react"
import { Check, MessageSquareWarning, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Textarea } from "@/app/_components/input/Textarea"
import type { ApprovalOutcome } from "@/app/_lib/issues/types"

type ApprovalDecisionFormProps = {
  /** Prefix for the field ids, unique on the page. */
  id: string
  /** Returns whether the decision was accepted. */
  onDecide: (outcome: ApprovalOutcome, note: string) => boolean
  /** Full-width buttons stacked for a phone. */
  stacked?: boolean
}

/** A note and the three answers an approver can give. Rejecting or asking for changes needs the note. */
export const ApprovalDecisionForm = ({ id, onDecide, stacked = false }: ApprovalDecisionFormProps) => {
  const t = useTranslations("ticket.approvals")
  const [note, setNote] = useState("")
  const [missingNote, setMissingNote] = useState(false)
  const [failed, setFailed] = useState(false)

  const decide = (outcome: ApprovalOutcome) => {
    if (outcome !== "approved" && !note.trim()) {
      setMissingNote(true)
      document.getElementById(`${id}-note`)?.focus()
      return
    }
    setMissingNote(false)
    setFailed(!onDecide(outcome, note))
  }

  const buttonClass = stacked ? "w-full" : ""

  return (
    <div className="flex flex-col gap-3">
      <Textarea
        id={`${id}-note`}
        label={t("note")}
        caption={t("noteCaption")}
        rows={3}
        maxLength={500}
        value={note}
        onChange={(event) => {
          setNote(event.target.value)
          setMissingNote(false)
        }}
        error={missingNote ? t("noteRequired") : undefined}
      />
      {failed && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {t("failed")}
        </p>
      )}
      <div className={`flex gap-2 ${stacked ? "flex-col" : "flex-wrap"}`}>
        <Button size={stacked ? "lg" : "sm"} icon={Check} className={buttonClass} onClick={() => decide("approved")}>
          {t("approve")}
        </Button>
        <Button
          size={stacked ? "lg" : "sm"}
          variant="secondary"
          icon={MessageSquareWarning}
          className={buttonClass}
          onClick={() => decide("changes_requested")}
        >
          {t("requestChanges")}
        </Button>
        <Button size={stacked ? "lg" : "sm"} variant="danger" icon={X} className={buttonClass} onClick={() => decide("rejected")}>
          {t("reject")}
        </Button>
      </div>
    </div>
  )
}
