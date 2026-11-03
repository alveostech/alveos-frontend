"use client"

import { useState, type ComponentProps } from "react"
import { Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { useOrganizationPeople } from "@/app/_lib/issues/use-organization-people"
import { useSession } from "@/app/_providers/session-provider"
import { NewIssueModal } from "./NewIssueModal"

type NewIssueButtonProps = Pick<ComponentProps<typeof Button>, "variant" | "icon" | "iconPosition"> & {
  /** Pre-fills the department, e.g. on its page. */
  departmentId?: number
  /** Pre-fills the project, e.g. on its page. */
  project?: { id: number, name: string } | null
}

/**
 * "New issue" in a page header, opening the New issue dialog. Issues are
 * created in the departments the user belongs to, in the active organization.
 */
export const NewIssueButton = ({ departmentId, project = null, variant, icon = Plus, iconPosition }: NewIssueButtonProps) => {
  const t = useTranslations("newIssueModal")
  const { memberships, activeOrganizationId } = useSession()
  const [open, setOpen] = useState(false)
  const followerCandidates = useOrganizationPeople()

  const membership = memberships.find((candidate) => candidate.organizationId === activeOrganizationId)
  const departments = (membership?.departmentUsers ?? [])
    .map(({ department }) => ({ id: department.id, name: department.name }))
    .sort((a, b) => a.name.localeCompare(b.name))

  if (departments.length === 0) {
    return (
      <Button variant={variant} size="sm" icon={icon} iconPosition={iconPosition} disabled title={t("noDepartments")}>
        {t("title")}
      </Button>
    )
  }

  return (
    <>
      <Button variant={variant} size="sm" icon={icon} iconPosition={iconPosition} onClick={() => setOpen(true)}>
        {t("title")}
      </Button>
      <NewIssueModal
        open={open}
        onClose={() => setOpen(false)}
        departments={departments}
        followerCandidates={followerCandidates}
        departmentId={departmentId}
        project={project}
      />
    </>
  )
}
