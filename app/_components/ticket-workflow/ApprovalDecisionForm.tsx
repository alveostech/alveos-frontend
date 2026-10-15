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
  /** The note's label is hidden and its rule moves into the placeholder: for a box that is already titled. */
  compact?: boolean
}

const OUTLINE = "bg-transparent! dark:border-[#2a2a31]! dark:bg-transparent! dark:hover:bg-white/5!"
const REJECT =
  "border-red-300! bg-transparent! text-red-700! hover:bg-red-50! dark:border-[#7f1d1d]! dark:bg-transparent! dark:text-[#fca5a5]! dark:hover:bg-red-950/40!"

/** A note and the three answers an approver can give. Rejecting or asking for changes needs the note. */
export const ApprovalDecisionForm = ({ id, onDecide, stacked = false, compact = false }: ApprovalDecisionFormProps) => {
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
        label={compact ? <span className="sr-only">{t("note")}</span> : t("note")}
        caption={compact ? undefined : t("noteCaption")}
        placeholder={compact ? t("notePlaceholder") : undefined}
        rows={compact ? 2 : 3}
        maxLength={500}
        value={note}
        onChange={(event) => {
          setNote(event.target.value)
          setMissingNote(false)
        }}
        error={missingNote ? t("noteRequired") : undefined}
        className={compact ? "dark:border-[#26262c]! dark:bg-[#141417]!" : ""}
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
          className={`${buttonClass} ${OUTLINE}`}
          onClick={() => decide("changes_requested")}
        >
          {t("requestChanges")}
        </Button>
        <Button size={stacked ? "lg" : "sm"} variant="secondary" icon={X} className={`${buttonClass} ${REJECT}`} onClick={() => decide("rejected")}>
          {t("reject")}
        </Button>
      </div>
    </div>
  )
}
