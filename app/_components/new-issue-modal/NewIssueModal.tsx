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

/*
 * Calypso look, always light — also when the app is dark: this dialog restyles
 * the shared Modal, Button and Input from outside, so the rest of the app keeps its own.
 */
const PANEL_CLASSES = [
  "scheme-light mt-24! mb-auto! max-w-[600px]! rounded-2xl! border-transparent! bg-white! text-[#12201F]! shadow-[0_24px_60px_rgba(12,42,45,0.28)]! open:backdrop:bg-[rgba(12,42,45,0.42)]!",
  // Header: title, mode switch and close button on one row, description below.
  "[&_header]:border-[#E3E9E8] [&_header]:pt-5 [&_header]:pr-5 [&_header]:pb-[18px] [&_header]:pl-6",
  "[&_h2]:text-[19px] [&_h2]:font-semibold [&_h2]:text-[#12201F]",
  "[&_header_p]:mt-1.5 [&_header_p]:text-[13.5px] [&_header_p]:leading-normal [&_header_p]:text-[#4F6260]",
  // Close button only: the mode switch's options are buttons too.
  "[&_header_button:not([role=radio])]:size-9 [&_header_button:not([role=radio])]:text-[#3D504E] [&_header_button:not([role=radio])_svg]:size-[18px] [&_header_button:not([role=radio]):hover]:bg-black/5!",
  // Body and footer.
  "[&>div>div]:py-[22px]",
  "[&_footer]:gap-2.5 [&_footer]:border-[#E3E9E8] [&_footer]:bg-[#FAFCFC]",
].join(" ")
const BUTTON_CLASSES =
  "h-10! rounded-[9px]! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6670]"
export const PRIMARY_BUTTON_CLASSES = [
  BUTTON_CLASSES,
  "border-0! bg-[#0B6670]! pr-4! pl-3! font-semibold! text-white! hover:bg-[#09565E]! [&>span]:gap-1.5 [&_svg]:size-4 [&_svg]:stroke-[2.2]",
].join(" ")
export const SECONDARY_BUTTON_CLASSES = [
  BUTTON_CLASSES,
  "border-[#C9D4D3]! bg-white! px-4! font-medium! text-[#12201F]! hover:bg-[#F2F5F5]!",
].join(" ")
const INPUT_CLASSES =
  "h-[46px]! rounded-[10px]! border-[1.5px]! bg-white! px-3.5! text-[15px]! placeholder:text-[#8A9A98]! focus:shadow-[0_0_0_3px_#DDEFEC]"
const INPUT_BORDER_CLASSES = "border-[#DCE4E3]! hover:border-[#C9D4D3]! focus:border-[#0B6670]!"
const INPUT_ERROR_CLASSES = "border-[#B3261E]!"
const LABEL_CLASSES = "text-[13px] font-semibold"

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
      title={t("title")}
      description={t("description")}
      className={PANEL_CLASSES}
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
          <Button variant="secondary" onClick={onClose} className={SECONDARY_BUTTON_CLASSES}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={Plus} className={PRIMARY_BUTTON_CLASSES}>
            {t("create")}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-[22px]">
        <Input
          id="new-issue-title"
          label={
            <span className={`${LABEL_CLASSES} ${titleError ? "text-[#B3261E]" : "text-[#12201F]"}`}>
              {t("issueTitle")}
              <span aria-hidden className="text-[#B3261E]"> *</span>
            </span>
          }
          placeholder={t("issueTitlePlaceholder")}
          required
          omitRequiredStar
          maxLength={200}
          autoComplete="off"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className={`${INPUT_CLASSES} ${titleError ? INPUT_ERROR_CLASSES : INPUT_BORDER_CLASSES}`}
          error={titleError ? <span className="text-[#B3261E]">{t("titleRequired")}</span> : undefined}
        />
        <div className="flex flex-col gap-2">
          <span aria-hidden className={`${LABEL_CLASSES} text-[#12201F]`}>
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
