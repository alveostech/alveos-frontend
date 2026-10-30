"use client"

import { useState, type FormEvent } from "react"
import { UserPlus } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { MultiSelectSearchable } from "@/app/_components/input/MultiSelectSearchable"
import { RadioGroup } from "@/app/_components/input/RadioGroup"
import { Select } from "@/app/_components/input/Select"

const FORM_ID = "add-department-members-form"
const NO_DEPARTMENT = ""

type Role = "MEMBER" | "ADMIN"
// In the project modal's order, so both read the same.
const ROLES: Role[] = ["ADMIN", "MEMBER"]

export type DepartmentMemberCandidate = {
  id: number
  name: string
  email: string
  /** The other departments they're in, for "Add whole department". */
  departments: { id: number, name: string }[]
}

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

/**
 * Adds members of the organization to a department, one by one or a whole other department at
 * once, all with one role — the same form as the project's "Add members".
 */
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
  const [wholeDepartmentId, setWholeDepartmentId] = useState(NO_DEPARTMENT)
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
      setWholeDepartmentId(NO_DEPARTMENT)
      setRole("MEMBER")
      setShowErrors(false)
      setSaveError(false)
    }
  }

  // Every department a candidate is in, once each, by name.
  const departments = [
    ...new Map(candidates.flatMap((person) => person.departments).map((department) => [department.id, department])).values(),
  ].sort((a, b) => a.name.localeCompare(b.name))
  const inDepartment = (person: DepartmentMemberCandidate, id: string) =>
    person.departments.some((department) => String(department.id) === id)

  // the people picked one by one, plus everyone in the picked department, once each
  const picked = candidates.filter(
    (person) => userIds.includes(String(person.id)) || inDepartment(person, wholeDepartmentId),
  )
  const peopleError = picked.length === 0 ? t("peopleRequired") : null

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
        userIds: picked.map(({ id }) => id),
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
          <Button type="submit" form={FORM_ID} icon={UserPlus} loading={saving} disabled={candidates.length === 0}>
            {picked.length > 0 ? t("addCount", { count: picked.length }) : t("add")}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-5">
        {candidates.length === 0
          ? <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("noCandidates")}</p>
          : (
            <>
              <MultiSelectSearchable
                id="add-department-members-people"
                label={t("people")}
                placeholder={t("peoplePlaceholder")}
                options={candidates.map(({ id, name, email }) => ({ value: String(id), label: name, subtitle: email }))}
                values={userIds}
                onChange={setUserIds}
                error={showErrors && peopleError}
              />
              <Select
                id="add-department-members-department"
                label={t("wholeDepartment")}
                caption={t("wholeDepartmentHint")}
                value={wholeDepartmentId}
                onChange={setWholeDepartmentId}
                options={[
                  { value: NO_DEPARTMENT, label: t("noDepartment") },
                  ...departments.map(({ id, name }) => ({
                    value: String(id),
                    label: name,
                    subtitle: t("departmentCount", { count: candidates.filter((person) => inDepartment(person, String(id))).length }),
                  })),
                ]}
              />
            </>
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
