"use client"

import { useState, type FormEvent } from "react"
import { Globe, Lock, Plus, Sparkle } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Callout } from "@/app/_components/callout/Callout"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { RadioCardGroup } from "@/app/_components/input/RadioCardGroup"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import type { TicketAudience, TicketType } from "@/app/_lib/issues/types"

const FORM_ID = "new-issue-form"

/** The types offered at creation; change and problem are set later, by the team. */
export const CREATE_TYPES = ["incident", "service_request", "question"] as const satisfies TicketType[]

export type NewIssueDraft = { title: string, audience: TicketAudience, type: TicketType }

/** Whether the AI assistant helps while filling the form. */
export type NewIssueMode = "form" | "assisted"

type NewIssueModalProps = {
  open: boolean
  onClose: () => void
  onCreate: (draft: NewIssueDraft, mode: NewIssueMode) => void
}

/** A title, who the ticket is for and its type — the rest is edited in the detail. */
export const NewIssueModal = ({ open, onClose, onCreate }: NewIssueModalProps) => {
  const t = useTranslations("newIssueModal")
  const [title, setTitle] = useState("")
  const [audience, setAudience] = useState<TicketAudience>("internal")
  const [type, setType] = useState<TicketType>("service_request")
  const [showErrors, setShowErrors] = useState(false)
  const [mode, setMode] = useState<NewIssueMode>("assisted")
  const [wasOpen, setWasOpen] = useState(open)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setTitle("")
      setAudience("internal")
      setType("service_request")
      setShowErrors(false)
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!title.trim()) {
      setShowErrors(true)
      return
    }
    onCreate({ title: title.trim(), audience, type }, mode)
  }

  const titleError = showErrors && !title.trim()

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={t("title")}
      description={t("description")}
      headerActions={
        <SegmentedControl
          label={t("mode.label")}
          size="md"
          value={mode}
          onChange={setMode}
          items={[
            { value: "form", label: t("mode.form") },
            { value: "assisted", label: t("mode.assisted"), icon: Sparkle },
          ]}
        />
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={Plus}>
            {t("create")}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Input
          id="new-issue-title"
          label={t("issueTitle")}
          placeholder={t("issueTitlePlaceholder")}
          required
          maxLength={200}
          autoComplete="off"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={titleError ? t("titleRequired") : undefined}
        />
        <div className="flex flex-col gap-2">
          <span aria-hidden className="text-sm font-medium">
            {t("audience")}
          </span>
          <SegmentedControl
            label={t("audience")}
            size="lg"
            value={audience}
            onChange={setAudience}
            items={[
              { value: "internal", label: t("audiences.internal"), icon: Lock },
              { value: "external", label: t("audiences.external"), icon: Globe },
            ]}
          />
          <Callout tone={audience === "external" ? "warning" : "accent"}>{t(`audienceNotes.${audience}`)}</Callout>
        </div>
        <RadioCardGroup
          name="new-issue-type"
          label={t("type")}
          value={type}
          onChange={setType}
          items={CREATE_TYPES.map((value) => ({
            value,
            label: t(`types.${value}.label`),
            caption: t(`types.${value}.caption`),
          }))}
        />
      </form>
    </Modal>
  )
}
