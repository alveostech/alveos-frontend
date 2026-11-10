"use client"

import { useState, type FormEvent } from "react"
import { Gift } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import type { OrganizationCredits } from "@/app/_lib/staff/credits"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { Textarea } from "@/app/_components/input/Textarea"

const FORM_ID = "grant-credits-form"

// as the API's limit
const MAX_GRANT = 10_000_000

type GrantCreditsModalProps = {
  open: boolean
  onClose: () => void
  organizationId: number
  /** With the credits as they are after the top-up; the modal closes itself. */
  onGranted: (credits: OrganizationCredits) => void
}

/** Tops up an organization's AI credits for this month, with a reason kept in the audit log. */
export const GrantCreditsModal = ({ open, onClose, organizationId, onGranted }: GrantCreditsModalProps) => {
  const t = useTranslations("grantCreditsModal")
  const [amount, setAmount] = useState("")
  const [reason, setReason] = useState("")
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  // Reset on each opening (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setAmount("")
      setReason("")
      setShowErrors(false)
      setFailed(false)
    }
  }

  const credits = /^\d+$/.test(amount.trim()) ? Number(amount.trim()) : 0
  const amountValid = credits >= 1 && credits <= MAX_GRANT

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!amountValid || !reason.trim()) {
      setShowErrors(true)
      return
    }
    setSaving(true)
    setFailed(false)
    void client.staff.grantOrganizationCredits({ organizationId, credits, reason: reason.trim() })
      .then(({ status, data }) => {
        if (status !== 200) {
          setFailed(true)
          return
        }
        onGranted(data)
        onClose()
      })
      .catch(() => setFailed(true))
      .finally(() => setSaving(false))
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t("title")}
      description={t("description")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>{t("cancel")}</Button>
          <Button type="submit" form={FORM_ID} icon={Gift} loading={saving}>{t("grant")}</Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="grant-credits-amount"
          inputMode="numeric"
          label={t("credits")}
          required
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          error={showErrors && !amountValid && t("invalid", { max: MAX_GRANT })}
        />
        <Textarea
          id="grant-credits-reason"
          label={t("reason")}
          caption={t("reasonCaption")}
          required
          rows={3}
          maxLength={1000}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          error={showErrors && !reason.trim() && t("reasonRequired")}
        />
        {failed && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{t("failed")}</p>}
      </form>
    </Modal>
  )
}
