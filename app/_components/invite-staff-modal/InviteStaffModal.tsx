"use client"

import { useState, type FormEvent } from "react"
import { Send } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { EMAIL_PATTERN } from "@/app/_components/input/EmailListInput"
import client from "@/sdk/client"

const FORM_ID = "invite-staff-form"

export type StaffInviteResult = { status: "INVITED" | "ADDED", email: string }

type InviteStaffModalProps = {
  open: boolean
  onClose: () => void
  /** After the invite went through; the modal closes itself. */
  onInvited: (result: StaffInviteResult) => void
}

/**
 * Invites someone to the Alveos staff: a new email gets a link to finish their account, an existing
 * account becomes staff right away (the API decides).
 */
export const InviteStaffModal = ({ open, onClose, onInvited }: InviteStaffModalProps) => {
  const t = useTranslations("inviteStaffModal")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [showErrors, setShowErrors] = useState(false)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<"alreadyStaff" | "failed" | null>(null)

  // Reset the form on each opening (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setName("")
      setEmail("")
      setShowErrors(false)
      setSendError(null)
    }
  }

  const trimmedEmail = email.trim()
  const nameError = showErrors && !name.trim() && t("errors.nameRequired")
  const emailError = showErrors && (
    trimmedEmail === "" ? t("errors.emailRequired") : !EMAIL_PATTERN.test(trimmedEmail) && t("errors.invalidEmail")
  )

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!name.trim() || !EMAIL_PATTERN.test(trimmedEmail)) {
      setShowErrors(true)
      return
    }
    setSending(true)
    setSendError(null)
    void client.staff
      .inviteStaff({ name: name.trim(), email: trimmedEmail })
      .then(({ status, data }) => {
        if (status !== 200) {
          setSendError(status === 409 ? "alreadyStaff" : "failed")
          return
        }
        onInvited({ status: data.status, email: trimmedEmail })
        onClose()
      })
      .catch(() => setSendError("failed"))
      .finally(() => setSending(false))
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
          <Button variant="secondary" onClick={onClose} disabled={sending}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={Send} loading={sending}>
            {t("send")}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="invite-staff-name"
          label={t("name")}
          caption={t("nameCaption")}
          required
          maxLength={255}
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={nameError}
        />
        <Input
          id="invite-staff-email"
          type="email"
          label={t("email")}
          required
          maxLength={255}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setSendError(null)
          }}
          error={emailError}
        />
        {sendError && (
          <p className="text-sm text-red-600 dark:text-red-400">{t(`errors.${sendError}`)}</p>
        )}
      </form>
    </Modal>
  )
}
