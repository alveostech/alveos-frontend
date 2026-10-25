"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Check, Save, Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { Button } from "@/app/_components/button/Button"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Input } from "@/app/_components/input/Input"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { LogoPicker } from "@/app/_components/logo-picker/LogoPicker"
import { useDepartmentClosing } from "@/app/_lib/issues/use-department-closing"
import { useDepartmentLogo } from "@/app/_lib/issues/use-department-logo"
import { useDepartment } from "../department-context"

const FORM_ID = "department-settings-form"
const MAX_CLOSING_DAYS = 365

type SaveError = "nameTaken" | "saveError"

/**
 * The department's own settings — open to its admins and to org admins.
 * Deleting the department is an organization-level decision: only org admins see that part.
 */
const DepartmentSettingsPage = () => {
  const t = useTranslations("department.settings")
  const tDelete = useTranslations("organization.departments.deleteModal")
  const router = useRouter()
  const { department, membership, memberCount, renameDepartment } = useDepartment()
  const isOrganizationAdmin = membership.role === "ADMIN"
  const { closing, saveClosing } = useDepartmentClosing(department.id)
  const { logo: savedLogo, saveLogo } = useDepartmentLogo(department.id)

  const [name, setName] = useState(department.name)
  const [logo, setLogo] = useState(savedLogo)
  const [autoClose, setAutoClose] = useState(closing.autoClose)
  const [days, setDays] = useState(String(closing.days))
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState<SaveError | null>(null)

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(false)

  const trimmedName = name.trim()
  const nameError = trimmedName === "" ? t("general.nameRequired") : null
  const daysNumber = Number(days)
  const daysError = autoClose && !(Number.isInteger(daysNumber) && daysNumber >= 1 && daysNumber <= MAX_CLOSING_DAYS)
    ? t("closing.daysInvalid", { max: MAX_CLOSING_DAYS })
    : null
  const nameUnchanged = trimmedName === department.name
  const closingUnchanged = autoClose === closing.autoClose && daysNumber === closing.days
  const logoUnchanged = logo === savedLogo
  const unchanged = nameUnchanged && closingUnchanged && logoUnchanged

  const flashSaved = () => {
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2000)
  }

  const handleSubmit = async(event: FormEvent) => {
    event.preventDefault()
    if (nameError || daysError) {
      setShowErrors(true)
      return
    }
    if (unchanged) {
      return
    }
    if (!closingUnchanged) {
      saveClosing({ autoClose, days: daysNumber })
    }
    if (!logoUnchanged) {
      saveLogo(logo)
    }
    if (nameUnchanged) {
      flashSaved()
      return
    }

    setSaving(true)
    setSaveError(null)
    try {
      const { status, data } = await client.departments.updateDepartment({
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
      renameDepartment(data.name)
      setName(data.name)
      flashSaved()
    } catch {
      setSaveError("saveError")
    } finally {
      setSaving(false)
    }
  }

  const openDelete = () => {
    setDeleteError(false)
    setDeleteOpen(true)
  }

  const confirmDelete = () => {
    setDeleting(true)
    setDeleteError(false)
    void client.departments.deleteDepartment({
      handler: { targetOrganizationId: department.organizationId },
      departmentId: department.id,
    })
      .then(({ status }) => {
        if (status !== 200) {
          setDeleteError(true)
          return
        }
        // the department is gone: back to the organization's list
        router.push("/dashboard/organization/departments")
      })
      .catch(() => setDeleteError(true))
      .finally(() => setDeleting(false))
  }

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-8">
        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("general.title")}</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("general.description")}</p>
          </div>
          <Input
            id="department-settings-name"
            label={t("general.name")}
            required
            maxLength={255}
            autoComplete="off"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setSaveError(null)
            }}
            error={
              (showErrors && nameError)
              || (saveError === "nameTaken" ? t("general.nameTaken") : undefined)
            }
          />
        </section>

        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("logo.title")}</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("logo.description")}</p>
          </div>
          <LogoPicker value={logo} onChange={setLogo} name={trimmedName || department.name} />
        </section>

        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("closing.title")}</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("closing.description")}</p>
          </div>
          <Checkbox
            id="department-settings-auto-close"
            label={t("closing.autoClose")}
            caption={t("closing.reopenHint")}
            checked={autoClose}
            onChange={(event) => setAutoClose(event.target.checked)}
          />
          <div className="max-w-56">
            <Input
              id="department-settings-closing-days"
              type="number"
              label={t("closing.days")}
              min={1}
              max={MAX_CLOSING_DAYS}
              step={1}
              disabled={!autoClose}
              value={days}
              onChange={(event) => setDays(event.target.value)}
              append={t("closing.daysUnit")}
              error={showErrors && daysError}
            />
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          {saveError === "saveError" && (
            <p className="mr-auto text-sm text-red-600 dark:text-red-400">{t("general.saveError")}</p>
          )}
          <Button type="submit" icon={saved ? Check : Save} loading={saving} disabled={unchanged && !saved}>
            {saved ? t("general.saved") : t("general.save")}
          </Button>
        </div>
      </form>

      {isOrganizationAdmin && (
        <section className="flex flex-col gap-4 border-t border-black/8 pt-8 dark:border-white/[.145]">
          <h2 className="text-base font-semibold text-red-700 dark:text-red-400">{t("danger.title")}</h2>
          <div className="flex items-center justify-between gap-4 rounded-lg border border-red-200 p-4 dark:border-red-900/60">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-black dark:text-zinc-50">{t("danger.delete")}</span>
              <span className="text-sm text-zinc-600 dark:text-zinc-400">{t("danger.deleteDescription")}</span>
            </div>
            <Button variant="danger" size="sm" icon={Trash2} onClick={openDelete}>
              {t("danger.deleteAction")}
            </Button>
          </div>
        </section>
      )}

      <ConfirmModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
        title={tDelete("title", { name: department.name })}
        confirmLabel={tDelete("confirm")}
        confirmIcon={Trash2}
        variant="danger"
        loading={deleting}
        error={deleteError ? tDelete("error") : undefined}
      >
        <p>{tDelete("body", { count: memberCount ?? 0 })}</p>
      </ConfirmModal>
    </div>
  )
}

export default DepartmentSettingsPage
