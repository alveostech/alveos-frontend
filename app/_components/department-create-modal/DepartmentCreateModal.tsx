"use client"

import { useState, type FormEvent } from "react"
import { Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { RadioCardGroup } from "@/app/_components/input/RadioCardGroup"
import { Select } from "@/app/_components/input/Select"
import { Textarea } from "@/app/_components/input/Textarea"
import { DEPARTMENT_TEMPLATE_PRESETS, type DepartmentTemplate } from "@/app/_lib/issues/department-templates"
import { DepartmentTemplatePreview } from "./DepartmentTemplatePreview"

const TEMPLATES = Object.keys(DEPARTMENT_TEMPLATE_PRESETS) as DepartmentTemplate[]

const FORM_ID = "department-create-form"

// MOCK: stands in for the organization's users until picking the admin at creation is wired to
// the API. The pick is not sent anywhere — admins are assigned from the Manage user drawer for now.
const MOCK_ADMIN_CANDIDATES = [
  { value: "1", label: "Anna Weber", subtitle: "anna.weber@example.com" },
  { value: "2", label: "Marco Rossi", subtitle: "marco.rossi@example.com" },
  { value: "3", label: "Elena Popescu", subtitle: "elena.popescu@example.com" },
  { value: "4", label: "Jonas Keller", subtitle: "jonas.keller@example.com" },
  { value: "5", label: "Giulia Bianchi", subtitle: "giulia.bianchi@example.com" },
]

type SaveError = "nameTaken" | "saveError"

type DepartmentCreateModalProps = {
  open: boolean
  onClose: () => void
  organizationId: number
  onSaved: () => void
}

/**
 * Creates a department, its statuses and types seeded from the picked template (Blank by default).
 * UI-only for the description and admin: the API doesn't take them yet.
 */
export const DepartmentCreateModal = ({
  open,
  onClose,
  organizationId,
  onSaved,
}: DepartmentCreateModalProps) => {
  const t = useTranslations("departmentCreateModal")
  const [name, setName] = useState("")
  const [adminId, setAdminId] = useState<string | undefined>(undefined)
  const [description, setDescription] = useState("")
  const [template, setTemplate] = useState<DepartmentTemplate>("BLANK")
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<SaveError | null>(null)

  // Reset the form on each opening (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setName("")
      setAdminId(undefined)
      setDescription("")
      setTemplate("BLANK")
      setShowErrors(false)
      setSaveError(null)
    }
  }

  const trimmedName = name.trim()
  const nameError = trimmedName === "" ? t("nameRequired") : null

  const handleSubmit = async(event: FormEvent) => {
    event.preventDefault()
    if (nameError) {
      setShowErrors(true)
      return
    }

    setSaving(true)
    setSaveError(null)
    try {
      const { status } = await client.departments.createDepartment({
        handler: { targetOrganizationId: organizationId },
        name: trimmedName,
        template,
      })
      if (status === 409) {
        setSaveError("nameTaken")
        return
      }
      if (status !== 200) {
        setSaveError("saveError")
        return
      }
      onSaved()
    } catch {
      setSaveError("saveError")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={t("title")}
      description={t("description")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={Plus} loading={saving}>
            {t("create")}
          </Button>
        </>
      }
    >
      <form
        id={FORM_ID}
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
        className="grid grid-cols-1 md:grid-cols-[1fr_1fr]"
      >
        {/* stays put while the modal body scrolls the preview (top-5 = the body's top padding) */}
        <div className="flex flex-col gap-4 md:sticky md:top-5 md:self-start">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="department-name"
              label={t("name")}
              required
              maxLength={255}
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
              error={
                (showErrors && nameError)
                || (saveError === "nameTaken" ? t("nameTaken") : undefined)
              }
            />
            <Select
              id="department-admin"
              label={t("admin")}
              options={MOCK_ADMIN_CANDIDATES}
              value={adminId}
              onChange={setAdminId}
              placeholder={t("adminPlaceholder")}
            />
          </div>
          <Textarea
            id="department-description"
            label={t("descriptionLabel")}
            rows={2}
            placeholder={t("descriptionHint")}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <RadioCardGroup
            name="department-template"
            label={t("startFromTemplate")}
            columns={2}
            value={template}
            onChange={setTemplate}
            items={TEMPLATES.map((preset) => ({
              value: preset,
              label: t(`templates.${preset}`),
              caption: t("templateCaption", {
                statuses: DEPARTMENT_TEMPLATE_PRESETS[preset].statuses.length,
                types: DEPARTMENT_TEMPLATE_PRESETS[preset].types.length,
              }),
            }))}
          />
          {saveError === "saveError" && (
            <p className="text-sm text-red-600 dark:text-red-400">{t("saveError")}</p>
          )}
        </div>
        <div className="mt-6 min-w-0 md:mt-0 md:min-w-80 md:pl-6">
          <DepartmentTemplatePreview
            templateName={t(`templates.${template}`)}
            preset={DEPARTMENT_TEMPLATE_PRESETS[template]}
          />
        </div>
      </form>
    </Modal>
  )
}
