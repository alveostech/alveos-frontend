"use client"

import { useState, type FormEvent } from "react"
import { Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { Select } from "@/app/_components/input/Select"
import { ISSUE_STATUSES, type IssueStatus, type IssueTemplateId } from "@/app/_lib/issues/types"
import { useIssueTemplates } from "@/app/_components/issue-detail/use-issue-templates"

const FORM_ID = "new-issue-form"
const NO_TEMPLATE = "__none"

export type NewIssueDraft = { title: string, status: IssueStatus, template: IssueTemplateId | null }

type NewIssueModalProps = {
  open: boolean
  onClose: () => void
  onCreate: (draft: NewIssueDraft) => void
}

/** A title, an optional template and the column it starts in — the rest is edited in the detail. */
export const NewIssueModal = ({ open, onClose, onCreate }: NewIssueModalProps) => {
  const t = useTranslations("newIssueModal")
  const tStatus = useTranslations("issueFields.status")
  const templates = useIssueTemplates()
  const [title, setTitle] = useState("")
  const [status, setStatus] = useState<IssueStatus>("todo")
  const [template, setTemplate] = useState<string>(NO_TEMPLATE)
  const [showErrors, setShowErrors] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setTitle("")
      setStatus("todo")
      setTemplate(NO_TEMPLATE)
      setShowErrors(false)
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!title.trim()) {
      setShowErrors(true)
      return
    }
    onCreate({
      title: title.trim(),
      status,
      template: template === NO_TEMPLATE ? null : (template as IssueTemplateId),
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("title")}
      description={t("description")}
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
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="new-issue-title"
          label={t("issueTitle")}
          placeholder={t("issueTitlePlaceholder")}
          required
          maxLength={200}
          autoComplete="off"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={showErrors && !title.trim() ? t("titleRequired") : undefined}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            id="new-issue-template"
            label={t("template")}
            value={template}
            onChange={setTemplate}
            options={[
              { value: NO_TEMPLATE, label: t("noTemplate") },
              ...templates.map((item) => ({ value: item.id, label: item.name })),
            ]}
          />
          <Select
            id="new-issue-status"
            label={t("status")}
            value={status}
            onChange={(value) => setStatus(value as IssueStatus)}
            options={ISSUE_STATUSES.map((item) => ({ value: item, label: tStatus(item) }))}
          />
        </div>
      </form>
    </Modal>
  )
}
