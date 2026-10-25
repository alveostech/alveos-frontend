"use client"

import { useState, type FormEvent } from "react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Input } from "@/app/_components/input/Input"
import type { ChecklistItemDetails, IssueChecklistEntry, PersonRef } from "@/app/_lib/issues/types"
import { PersonField } from "./IssuePropertyFields"

type ChecklistItemModalProps = {
  open: boolean
  onClose: () => void
  /** The item to edit; kept by the parent after closing, so the form doesn't empty while it fades out. */
  item: IssueChecklistEntry | null
  /** Who can own the item: people with access to the issue. */
  people: PersonRef[]
  /** Saves every detail at once; the parent closes the modal. */
  onSave: (details: ChecklistItemDetails) => void
}

/**
 * Edits a checklist item's text, owner, due date and reminder, saved together
 * so the change is one line of the issue's activity. Cancel drops the edits.
 */
export const ChecklistItemModal = ({ open, onClose, item, people, onSave }: ChecklistItemModalProps) => {
  const t = useTranslations("issueDetail.checklist")
  const formId = `checklist-item-form-${item?.id ?? "none"}`
  const [text, setText] = useState("")
  const [assignee, setAssignee] = useState<PersonRef | null>(null)
  const [due, setDue] = useState("")
  const [reminder, setReminder] = useState(false)
  const [showErrors, setShowErrors] = useState(false)

  // Starts from the item on each opening: the modal stays mounted between them.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open && item) {
      setText(item.text)
      setAssignee(item.assignee)
      setDue(item.due ?? "")
      setReminder(item.reminder)
      setShowErrors(false)
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) {
      setShowErrors(true)
      return
    }
    onSave({ text: trimmed, assignee, due: due || null, reminder: due !== "" && reminder })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t("editTitle")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={formId}>
            {t("save")}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id={`${formId}-text`}
          label={t("text")}
          required
          value={text}
          onChange={(event) => setText(event.target.value)}
          error={showErrors && !text.trim() && t("textRequired")}
        />
        <PersonField
          id={`${formId}-owner`}
          label={t("owner")}
          variant="default"
          people={people}
          value={assignee}
          onChange={setAssignee}
          noneLabel={t("noOwner")}
        />
        <Input id={`${formId}-due`} type="date" label={t("due")} value={due} onChange={(event) => setDue(event.target.value)} />
        <Checkbox
          id={`${formId}-reminder`}
          label={t("reminderHint")}
          caption={due === "" ? t("reminderNeedsDue") : undefined}
          checked={due !== "" && reminder}
          disabled={due === ""}
          onChange={(event) => setReminder(event.target.checked)}
        />
      </form>
    </Modal>
  )
}
