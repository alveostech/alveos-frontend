"use client"

import { useState, type FormEvent } from "react"
import { Check, Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { MultiSelectSearchable } from "@/app/_components/input/MultiSelectSearchable"

const FORM_ID = "department-form"

// MOCK: stands in for the organization's users until picking admins at creation is wired to
// the API. Picks are not sent anywhere — admins are assigned from the Manage user drawer for now.
const MOCK_ADMIN_CANDIDATES = [
  { value: "1", label: "Anna Weber", subtitle: "anna.weber@example.com" },
  { value: "2", label: "Marco Rossi", subtitle: "marco.rossi@example.com" },
  { value: "3", label: "Elena Popescu", subtitle: "elena.popescu@example.com" },
  { value: "4", label: "Jonas Keller", subtitle: "jonas.keller@example.com" },
  { value: "5", label: "Giulia Bianchi", subtitle: "giulia.bianchi@example.com" },
]

type SaveError = "nameTaken" | "saveError"

type DepartmentModalProps = {
  open: boolean
  onClose: () => void
  organizationId: number
  /** The department to rename; `null` creates a new one. Kept by the parent through the exit animation. */
  department: { id: number, name: string } | null
  onSaved: () => void
}

/** Creates a department, or renames an existing one. */
export const DepartmentModal = ({
  open,
  onClose,
  organizationId,
  department,
  onSaved,
}: DepartmentModalProps) => {
  const t = useTranslations("departmentModal")
  const [name, setName] = useState("")
  const [adminIds, setAdminIds] = useState<string[]>([])
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<SaveError | null>(null)
  const isRename = department !== null

  // Reset the form on each opening (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setName(department?.name ?? "")
      setAdminIds([])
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
      // renaming is scoped to the department (department admins can do it too), creating to the organization
      const { status } = isRename
        ? await client.departments.updateDepartment({ handler: { targetDepartmentId: department.id }, name: trimmedName })
        : await client.departments.createDepartment({ handler: { targetOrganizationId: organizationId }, name: trimmedName })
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
      title={isRename ? t("renameTitle") : t("createTitle")}
      description={isRename ? undefined : t("createDescription")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={isRename ? Check : Plus} loading={saving}>
            {isRename ? t("rename") : t("create")}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-5">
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
        {!isRename && (
          <MultiSelectSearchable
            id="department-admins"
            label={t("admins")}
            options={MOCK_ADMIN_CANDIDATES}
            values={adminIds}
            onChange={setAdminIds}
            placeholder={t("adminsPlaceholder")}
            caption={t("adminsPreview")}
          />
        )}
        {saveError === "saveError" && (
          <p className="text-sm text-red-600 dark:text-red-400">{t("saveError")}</p>
        )}
      </form>
    </Modal>
  )
}
