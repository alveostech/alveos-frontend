"use client"

import { useState, type FormEvent } from "react"
import { UserPlus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { MultiSelectSearchable } from "@/app/_components/input/MultiSelectSearchable"
import { RadioGroup } from "@/app/_components/input/RadioGroup"
import { Select } from "@/app/_components/input/Select"
import { PROJECT_ROLES, type MockPerson, type ProjectRole } from "@/app/_lib/issues/types"

const FORM_ID = "add-project-members-form"
const NO_DEPARTMENT = ""

type AddProjectMembersModalProps = {
  open: boolean
  onClose: () => void
  /** People of the organization who aren't in the project yet. */
  candidates: MockPerson[]
  /** Offered as "Add whole department" when the project allows it; omit to offer people only. */
  departments?: { id: number, name: string }[]
  /** The role picked when the modal opens: the project's default for new members. */
  defaultRole: ProjectRole
  /** Everyone to add, picked one by one or with their whole department, all with one role. */
  onAdd: (people: MockPerson[], role: ProjectRole) => void
}

/** Adds people of the organization to a project, one by one or a whole department at once, all with one role. */
export const AddProjectMembersModal = ({ open, onClose, candidates, departments, defaultRole, onAdd }: AddProjectMembersModalProps) => {
  const t = useTranslations("addProjectMembersModal")
  const tRoles = useTranslations("project.members.roles")
  const [userIds, setUserIds] = useState<string[]>([])
  const [departmentId, setDepartmentId] = useState(NO_DEPARTMENT)
  const [role, setRole] = useState<ProjectRole>(defaultRole)
  const [showErrors, setShowErrors] = useState(false)

  // Reset the form on each opening (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setUserIds([])
      setDepartmentId(NO_DEPARTMENT)
      setRole(defaultRole)
      setShowErrors(false)
    }
  }

  // the people picked one by one, plus everyone in the picked department, once each
  const picked = candidates.filter(
    (person) => userIds.includes(String(person.id)) || String(person.department.id) === departmentId,
  )
  const peopleError = picked.length === 0 ? t("peopleRequired") : null

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (peopleError) {
      setShowErrors(true)
      return
    }
    onAdd(picked, role)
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
          <Button type="submit" form={FORM_ID} icon={UserPlus} disabled={candidates.length === 0}>
            {picked.length > 0 ? t("addCount", { count: picked.length }) : t("add")}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
        {candidates.length === 0
          ? <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("noCandidates")}</p>
          : (
            <>
              <MultiSelectSearchable
                id="add-project-members-people"
                label={t("people")}
                placeholder={t("peoplePlaceholder")}
                options={candidates.map(({ id, name, email }) => ({ value: String(id), label: name, subtitle: email }))}
                values={userIds}
                onChange={setUserIds}
                error={showErrors && peopleError}
              />
              {departments && (
                <Select
                  id="add-project-members-department"
                  label={t("wholeDepartment")}
                  caption={t("wholeDepartmentHint")}
                  value={departmentId}
                  onChange={setDepartmentId}
                  options={[
                    { value: NO_DEPARTMENT, label: t("noDepartment") },
                    ...departments.map(({ id, name }) => ({
                      value: String(id),
                      label: name,
                      subtitle: t("departmentCount", { count: candidates.filter((person) => person.department.id === id).length }),
                    })),
                  ]}
                />
              )}
            </>
          )}
        <RadioGroup
          name="add-project-members-role"
          label={t("role")}
          value={role}
          onChange={(value) => setRole(value as ProjectRole)}
          items={PROJECT_ROLES.map((value) => ({ value, label: tRoles(value) }))}
          disabled={candidates.length === 0}
        />
      </form>
    </Modal>
  )
}
