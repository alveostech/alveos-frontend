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
import { DepartmentTemplatePreview } from "./DepartmentTemplatePreview"
import type { DepartmentSummarySchema } from "@/sdk/api"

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
  /** The organization's existing departments: each one is offered as a template to start from. */
  departments: DepartmentSummarySchema[]
  onSaved: () => void
}

/**
 * Creates a department. UI-only beyond the name: the description, admin and template are
 * collected and previewed, but the API only takes the name for now.
 */
export const DepartmentCreateModal = ({
  open,
  onClose,
  organizationId,
  departments,
  onSaved,
}: DepartmentCreateModalProps) => {
  const t = useTranslations("departmentCreateModal")
  const [name, setName] = useState("")
  const [adminId, setAdminId] = useState<string | undefined>(undefined)
  const [description, setDescription] = useState("")
  // The template is optional: with none picked, the preview column isn't shown.
  const [templateId, setTemplateId] = useState<string | null>(null)
  const template = departments.find((department) => String(department.id) === templateId) ?? null
  // kept after deselecting, so the preview doesn't empty out while its column closes
  const [shownTemplate, setShownTemplate] = useState<DepartmentSummarySchema | null>(null)
  if (template && template !== shownTemplate) {
    setShownTemplate(template)
  }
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
      setTemplateId(null)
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
      size={templateId ? "xl" : "lg"}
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
        // the preview column opens by growing from 0fr, while the modal widens to make room
        className={`grid grid-cols-1 transition-[grid-template-columns] duration-200 ease-out ${
          templateId ? "md:grid-cols-[1fr_1fr]" : "md:grid-cols-[1fr_0fr]"
        }`}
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
          {/* only when the organization already has departments to start from */}
          {departments.length > 0 && (
            <RadioCardGroup
              name="department-template"
              label={t("startFromTemplate")}
              columns={2}
              value={templateId ?? undefined}
              onChange={setTemplateId}
              onDeselect={() => setTemplateId(null)}
              items={departments.map((department) => ({
                value: String(department.id),
                label: department.name,
                caption: t("templateCaption", { count: department.memberCount }),
              }))}
            />
          )}
          {saveError === "saveError" && (
            <p className="text-sm text-red-600 dark:text-red-400">{t("saveError")}</p>
          )}
        </div>
        {/* the last template stays rendered while the column closes, so it doesn't empty out mid-animation */}
        <div
          aria-hidden={!templateId}
          className={`min-w-0 overflow-hidden transition-opacity duration-200 ${
            templateId ? "mt-6 opacity-100 md:mt-0" : "max-md:hidden opacity-0"
          }`}
        >
          {shownTemplate && (
            <div className="md:min-w-80 md:pl-6">
              <DepartmentTemplatePreview departmentName={shownTemplate.name} />
            </div>
          )}
        </div>
      </form>
    </Modal>
  )
}
