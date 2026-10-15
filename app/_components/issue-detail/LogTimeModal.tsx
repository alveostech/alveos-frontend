"use client"

import { useState, type FormEvent } from "react"
import { Clock } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { Textarea } from "@/app/_components/input/Textarea"
import { issuesStore } from "@/app/_lib/issues/issues-store"

type LogTimeModalProps = {
  open: boolean
  onClose: () => void
  issueId: number
  me: string
}

/** Adds one time entry: hours worked and, optionally, on what. The total is added up from the entries. */
export const LogTimeModal = ({ open, onClose, issueId, me }: LogTimeModalProps) => {
  const t = useTranslations("issueDetail.timeLog")
  const [hours, setHours] = useState("")
  const [note, setNote] = useState("")
  const [showErrors, setShowErrors] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)
  const formId = `issue-${issueId}-log-time`

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setHours("")
      setNote("")
      setShowErrors(false)
    }
  }

  const value = Number(hours)
  const valid = hours.trim() !== "" && Number.isFinite(value) && value > 0 && value <= 24

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!valid) {
      setShowErrors(true)
      return
    }
    issuesStore.logTime(issueId, me, Math.round(value * 4) / 4, note.trim())
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t("title", { id: issueId })}
      description={t("description")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={formId} icon={Clock}>
            {t("save")}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={submit} className="flex flex-col gap-4">
        <Input
          id={`${formId}-hours`}
          type="number"
          inputMode="decimal"
          min={0.25}
          max={24}
          step={0.25}
          required
          label={t("hours")}
          caption={t("hoursCaption")}
          value={hours}
          onChange={(event) => setHours(event.target.value)}
          error={showErrors && !valid ? t("hoursInvalid") : undefined}
          className="font-mono"
        />
        <Textarea
          id={`${formId}-note`}
          label={t("note")}
          rows={2}
          maxLength={200}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </form>
    </Modal>
  )
}
