"use client"

import { useState, type FormEvent } from "react"
import { UserPlus } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { MultiSelectSearchable } from "@/app/_components/input/MultiSelectSearchable"
import { RadioGroup } from "@/app/_components/input/RadioGroup"

const FORM_ID = "add-department-members-form"

type Role = "MEMBER" | "ADMIN"
const ROLES: Role[] = ["MEMBER", "ADMIN"]

export type DepartmentMemberCandidate = { id: number, name: string, email: string }

type AddDepartmentMembersModalProps = {
  open: boolean
  onClose: () => void
  departmentId: number
  /**
   * Organization members who aren't in the department yet, loaded by the parent before the
   * modal opens — fetching them on open would render a placeholder first and resize the modal.
   */
  candidates: DepartmentMemberCandidate[]
  onAdded: () => void
}

/** Adds members of the organization to a department, all with one role. */
export const AddDepartmentMembersModal = ({
  open,
  onClose,
  departmentId,
  candidates,
  onAdded,
}: AddDepartmentMembersModalProps) => {
  const t = useTranslations("addDepartmentMembersModal")
  const tManage = useTranslations("manageUserDrawer")
  const [userIds, setUserIds] = useState<string[]>([])
  const [role, setRole] = useState<Role>("MEMBER")
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)

  // Reset the form on each opening (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setUserIds([])
      setRole("MEMBER")
      setShowErrors(false)
      setSaveError(false)
    }
  }

  const peopleError = userIds.length === 0 ? t("peopleRequired") : null

  const handleSubmit = async(event: FormEvent) => {
    event.preventDefault()
    if (peopleError) {
      setShowErrors(true)
      return
    }

    setSaving(true)
    setSaveError(false)
    try {
      const { status } = await client.departments.addDepartmentUsers({
        handler: { targetDepartmentId: departmentId },
        userIds: userIds.map(Number),
        role,
      })
      if (status !== 200) {
        setSaveError(true)
        return
      }
      onAdded()
    } catch {
      setSaveError(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("title")}
      description={t("description")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={UserPlus} loading={saving}>
            {userIds.length > 0 ? t("addCount", { count: userIds.length }) : t("add")}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-5">
        {candidates.length === 0
          ? <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("noCandidates")}</p>
          : (
            <MultiSelectSearchable
              id="add-department-members-people"
              label={t("people")}
              required
              placeholder={t("peoplePlaceholder")}
              options={candidates.map(({ id, name, email }) => ({ value: String(id), label: name, subtitle: email }))}
              values={userIds}
              onChange={setUserIds}
              error={showErrors && peopleError}
            />
          )}
        <RadioGroup
          name="add-department-members-role"
          label={t("role")}
          value={role}
          onChange={(value) => setRole(value as Role)}
          items={ROLES.map((value) => ({ value, label: tManage(`departmentRoles.${value}`) }))}
          disabled={candidates.length === 0}
        />
        {saveError && <p className="text-sm text-red-600 dark:text-red-400">{t("saveError")}</p>}
      </form>
    </Modal>
  )
}
