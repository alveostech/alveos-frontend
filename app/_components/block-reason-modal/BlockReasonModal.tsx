"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import { Ban } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Textarea } from "@/app/_components/input/Textarea"

const FORM_ID = "block-reason-form"

// as the API's limit
const MAX_REASON_LENGTH = 1000

type BlockReasonModalProps = {
  open: boolean
  onClose: () => void
  title: ReactNode
  /** What blocking does: who loses what, what stays. */
  description: ReactNode
  confirmLabel: string
  /** Runs the block with the reason typed; resolves to whether it went through. The modal closes on success. */
  onConfirm: (reason: string) => Promise<boolean>
}

/** Asks the staff why before blocking an account or an organization: the reason is kept in the audit log. */
export const BlockReasonModal = ({ open, onClose, title, description, confirmLabel, onConfirm }: BlockReasonModalProps) => {
  const t = useTranslations("blockReasonModal")
  const [reason, setReason] = useState("")
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  // Reset on each opening (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setReason("")
      setShowErrors(false)
      setFailed(false)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!reason.trim()) {
      setShowErrors(true)
      return
    }
    setSaving(true)
    setFailed(false)
    void onConfirm(reason.trim())
      .then((done) => {
        if (done) {
          onClose()
        } else {
          setFailed(true)
        }
      })
      .catch(() => setFailed(true))
      .finally(() => setSaving(false))
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} variant="danger" icon={Ban} loading={saving}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-3">
        <Textarea
          id="block-reason"
          label={t("reason")}
          caption={t("reasonCaption")}
          required
          rows={3}
          maxLength={MAX_REASON_LENGTH}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          error={showErrors && !reason.trim() && t("reasonRequired")}
        />
        {failed && <p className="text-sm text-red-600 dark:text-red-400">{t("failed")}</p>}
      </form>
    </Modal>
  )
}
