"use client"

import { useState, type FormEvent } from "react"
import { Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { Select } from "@/app/_components/input/Select"
import { CUSTOM_FIELD_KINDS, type CustomFieldKind } from "@/app/_lib/issues/use-department-issue-types"

const FORM_ID = "add-custom-field-form"

type AddCustomFieldModalProps = {
  open: boolean
  onClose: () => void
  onAdd: (name: string, kind: CustomFieldKind) => void
}

/**
 * Asks a new custom field's name and kind; a select field's options are added
 * afterwards. Give it a new `key` per opening, so the form starts empty.
 */
export const AddCustomFieldModal = ({ open, onClose, onAdd }: AddCustomFieldModalProps) => {
  const t = useTranslations("addCustomFieldModal")
  const tKind = useTranslations("customFieldKinds")
  const tDialog = useTranslations("dialog")
  const [name, setName] = useState("")
  const [kind, setKind] = useState<CustomFieldKind>("text")
  const [showErrors, setShowErrors] = useState(false)

  const trimmedName = name.trim()

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!trimmedName) {
      setShowErrors(true)
      return
    }
    onAdd(trimmedName, kind)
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
          <Button variant="secondary" size="sm" onClick={onClose}>
            {tDialog("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} size="sm" icon={Plus}>
            {t("confirm")}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="add-custom-field-name"
          label={t("name")}
          required
          maxLength={255}
          autoComplete="off"
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={showErrors && !trimmedName ? t("nameRequired") : undefined}
        />
        <Select
          id="add-custom-field-kind"
          label={t("kind")}
          caption={t("kindHint")}
          value={kind}
          onChange={(value) => setKind(value as CustomFieldKind)}
          options={CUSTOM_FIELD_KINDS.map((value) => ({ value, label: tKind(value) }))}
        />
      </form>
    </Modal>
  )
}
