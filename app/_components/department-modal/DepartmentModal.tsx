"use client"

import { useState, type FormEvent } from "react"
import { Check } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"

const FORM_ID = "department-form"

type SaveError = "nameTaken" | "saveError"

type DepartmentModalProps = {
  open: boolean
  onClose: () => void
  /** The department to rename. Kept by the parent through the exit animation. */
  department: { id: number, name: string } | null
  onSaved: () => void
}

/** Renames a department. Creating one is `DepartmentCreateModal`. */
export const DepartmentModal = ({
  open,
  onClose,
  department,
  onSaved,
}: DepartmentModalProps) => {
  const t = useTranslations("departmentModal")
  const [name, setName] = useState("")
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<SaveError | null>(null)

  // Reset the form on each opening (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setName(department?.name ?? "")
      setShowErrors(false)
      setSaveError(null)
    }
  }

  const trimmedName = name.trim()
  const nameError = trimmedName === "" ? t("nameRequired") : null

  const handleSubmit = async(event: FormEvent) => {
    event.preventDefault()
    if (nameError || department === null) {
      setShowErrors(true)
      return
    }

    setSaving(true)
    setSaveError(null)
    try {
      // scoped to the department, so department admins can rename it too
      const { status } = await client.departments.updateDepartment({
        handler: { targetDepartmentId: department.id },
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
      title={t("renameTitle")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={Check} loading={saving}>
            {t("rename")}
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
        {saveError === "saveError" && (
          <p className="text-sm text-red-600 dark:text-red-400">{t("saveError")}</p>
        )}
      </form>
    </Modal>
  )
}
