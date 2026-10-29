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
import { saveDepartmentCreator } from "@/app/_lib/issues/use-department-creator"
import { saveDepartmentDescription } from "@/app/_lib/issues/use-department-description"
import { useSession } from "@/app/_providers/session-provider"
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
 * Creates a department, its statuses and types seeded from the picked template (Blank when none is
 * picked). The modal widens to show the template's preview only once a template is picked.
 * The description and admin (required here) aren't sent: the API doesn't take them yet. The description
 * goes to the local mock store instead, like who created it; the admin pick is UI-only.
 */
export const DepartmentCreateModal = ({
  open,
  onClose,
  organizationId,
  onSaved,
}: DepartmentCreateModalProps) => {
  const t = useTranslations("departmentCreateModal")
  const { user } = useSession()
  const [name, setName] = useState("")
  const [adminId, setAdminId] = useState<string | undefined>(undefined)
  const [description, setDescription] = useState("")
  const [template, setTemplate] = useState<DepartmentTemplate | null>(null)
  // What the preview shows: kept after the template is cleared, so it doesn't empty out while
  // the column collapses.
  const [previewTemplate, setPreviewTemplate] = useState<DepartmentTemplate>("BLANK")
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
      setTemplate(null)
      setShowErrors(false)
      setSaveError(null)
    }
  }

  const trimmedName = name.trim()
  const nameError = trimmedName === "" ? t("nameRequired") : null
  const adminError = adminId === undefined ? t("adminRequired") : null

  const handleSubmit = async(event: FormEvent) => {
    event.preventDefault()
    if (nameError || adminError) {
      setShowErrors(true)
      return
    }

    setSaving(true)
    setSaveError(null)
    try {
      const { status, data } = await client.departments.createDepartment({
        handler: { targetOrganizationId: organizationId },
        name: trimmedName,
        template: template ?? "BLANK",
      })
      if (status === 409) {
        setSaveError("nameTaken")
        return
      }
      if (status !== 200) {
        setSaveError("saveError")
        return
      }
      const trimmedDescription = description.trim()
      if (trimmedDescription) {
        saveDepartmentDescription(data.id, trimmedDescription)
      }
      if (user) {
        saveDepartmentCreator(data.id, { name: user.name, avatarColor: user.avatarColor })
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
      size={template ? "xl" : "lg"}
      // Slower, softer widening than the Modal's default — one value per transitioned property,
      // in the Modal's order: opacity, scale, max-width, display, overlay.
      className="[transition-duration:200ms,200ms,450ms,200ms,200ms]! [transition-timing-function:ease-out,ease-out,cubic-bezier(0.22,1,0.36,1),ease-out,ease-out]!"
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
        className={`grid grid-cols-1 transition-[grid-template-columns] duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          template
            ? "md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
            : "md:grid-cols-[minmax(0,1fr)_minmax(0,0fr)]"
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
              required
              error={showErrors && adminError}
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
            value={template ?? undefined}
            onChange={(preset) => {
              setTemplate(preset)
              setPreviewTemplate(preset)
            }}
            onDeselect={() => setTemplate(null)}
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
        <div
          inert={!template}
          aria-hidden={!template}
          className={`min-w-0 overflow-hidden transition-opacity ease-out motion-reduce:transition-none ${
            template ? "opacity-100 delay-150 duration-300" : "opacity-0 duration-150 max-md:hidden md:h-0"
          }`}
        >
          <div className="mt-6 md:mt-0 md:min-w-80 md:pl-6">
            <DepartmentTemplatePreview
              templateName={t(`templates.${previewTemplate}`)}
              preset={DEPARTMENT_TEMPLATE_PRESETS[previewTemplate]}
            />
          </div>
        </div>
      </form>
    </Modal>
  )
}
