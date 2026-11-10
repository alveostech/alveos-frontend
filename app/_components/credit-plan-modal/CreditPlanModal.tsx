"use client"

import { useState, type FormEvent } from "react"
import { Save } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import type { OrganizationCredits } from "@/app/_lib/staff/credits"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { Switch } from "@/app/_components/input/Switch"

const FORM_ID = "credit-plan-form"

// as the API's limit
const MAX_CREDITS = 100_000_000

type CreditPlanModalProps = {
  open: boolean
  onClose: () => void
  organizationId: number
  /** The plan as it is: the form starts from it. */
  credits: OrganizationCredits
  /** With the credits as they are after the change; the modal closes itself. */
  onSaved: (credits: OrganizationCredits) => void
}

const text = (value: number | null) => (value === null ? "" : String(value))

/** A whole number of credits, or null for an empty field; undefined when it isn't one. */
const parseCredits = (value: string) => {
  const trimmed = value.trim()
  if (trimmed === "") {
    return null
  }
  return /^\d+$/.test(trimmed) && Number(trimmed) <= MAX_CREDITS ? Number(trimmed) : undefined
}

/**
 * Sets an organization's monthly AI credits (empty: no limit) and what happens past them: stop, or go on
 * into overage up to a cap (empty: no cap). Applies to this month at once.
 */
export const CreditPlanModal = ({ open, onClose, organizationId, credits, onSaved }: CreditPlanModalProps) => {
  const t = useTranslations("creditPlanModal")
  const [monthly, setMonthly] = useState("")
  const [overage, setOverage] = useState(false)
  const [cap, setCap] = useState("")
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  // Reset on each opening, to the plan as it is (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setMonthly(text(credits.monthlyCredits))
      setOverage(credits.overageEnabled)
      setCap(text(credits.overageCapCredits))
      setShowErrors(false)
      setFailed(false)
    }
  }

  const monthlyCredits = parseCredits(monthly)
  const overageCapCredits = parseCredits(cap)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (monthlyCredits === undefined || (overage && overageCapCredits === undefined)) {
      setShowErrors(true)
      return
    }
    setSaving(true)
    setFailed(false)
    void client.staff.setOrganizationCreditPlan({
      organizationId,
      monthlyCredits,
      overageEnabled: overage,
      overageCapCredits: overage ? overageCapCredits ?? null : null,
    })
      .then(({ status, data }) => {
        if (status !== 200) {
          setFailed(true)
          return
        }
        onSaved(data)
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
          <Button type="submit" form={FORM_ID} icon={Save} loading={saving}>{t("save")}</Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="credit-plan-monthly"
          inputMode="numeric"
          label={t("monthly")}
          caption={t("monthlyCaption")}
          value={monthly}
          onChange={(event) => setMonthly(event.target.value)}
          error={showErrors && monthlyCredits === undefined && t("invalid")}
        />
        <Switch checked={overage} onChange={setOverage} label={t("overage")} description={t("overageDescription")} />
        {overage && (
          <Input
            id="credit-plan-cap"
            inputMode="numeric"
            label={t("cap")}
            caption={t("capCaption")}
            value={cap}
            onChange={(event) => setCap(event.target.value)}
            error={showErrors && overageCapCredits === undefined && t("invalid")}
          />
        )}
        {failed && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{t("failed")}</p>}
      </form>
    </Modal>
  )
}
