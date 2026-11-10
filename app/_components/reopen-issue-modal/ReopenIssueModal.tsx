"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Textarea } from "@/app/_components/input/Textarea"

type ReopenIssueModalProps = {
  open: boolean
  onClose: () => void
  issueTitle: string
  onConfirm: (reason: string) => void
}

const MAX_REASON_LENGTH = 5000

/**
 * Asks why a closed issue is reopened: the reason is required, and is kept on the issue as an internal
 * note. Give it a new `key` per reopening, so the reason starts over.
 */
export const ReopenIssueModal = ({ open, onClose, issueTitle, onConfirm }: ReopenIssueModalProps) => {
  const t = useTranslations("reopenIssueModal")
  const tDialog = useTranslations("dialog")
  const [reason, setReason] = useState("")
  const [showError, setShowError] = useState(false)
  const trimmed = reason.trim()

  const confirm = () => {
    if (!trimmed) {
      setShowError(true)
      return
    }
    onConfirm(trimmed)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t("title")}
      description={t("description", { issue: issueTitle })}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose}>
            {tDialog("cancel")}
          </Button>
          <Button size="sm" disabled={showError && !trimmed} onClick={confirm}>
            {t("confirm")}
          </Button>
        </>
      }
    >
      <Textarea
        id="reopen-issue-reason"
        label={t("reason")}
        required
        rows={3}
        maxLength={MAX_REASON_LENGTH}
        placeholder={t("reasonPlaceholder")}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        error={showError && !trimmed ? t("reasonRequired") : undefined}
      />
    </Modal>
  )
}
