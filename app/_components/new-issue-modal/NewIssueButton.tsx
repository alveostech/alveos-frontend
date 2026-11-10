"use client"

import { useState, type ComponentProps } from "react"
import { useRouter } from "next/navigation"
import { Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { useReachableDepartments } from "@/app/_hooks/use-my-departments"
import { useOrganizationPeople } from "@/app/_lib/issues/use-organization-people"
import { useSession } from "@/app/_providers/session-provider"
import { NewIssueModal } from "./NewIssueModal"

type NewIssueButtonProps = Pick<ComponentProps<typeof Button>, "variant" | "icon" | "iconPosition"> & {
  /** Pre-fills the department, e.g. on its page. */
  departmentId?: number
  /** Pre-fills the project (and, without `departmentId`, one of its departments), e.g. on its page or the issues filtered by it. */
  projectId?: number | null
}

/**
 * "New issue" in a page header, opening the New issue dialog, in the active organization. Organization
 * admins create issues in any of its departments, member of it or not, so for them the button is always
 * clickable; everyone else in the departments they belong to.
 */
export const NewIssueButton = ({ departmentId, projectId = null, variant, icon = Plus, iconPosition }: NewIssueButtonProps) => {
  const t = useTranslations("newIssueModal")
  const router = useRouter()
  const { memberships, activeOrganizationId } = useSession()
  const [open, setOpen] = useState(false)
  const followerCandidates = useOrganizationPeople()

  const isOrganizationAdmin = memberships.find((candidate) => candidate.organizationId === activeOrganizationId)?.role === "ADMIN"
  // `null` while an organization admin's list loads
  const reachable = useReachableDepartments()
  const departments = reachable && [...reachable].sort((a, b) => a.name.localeCompare(b.name))

  if (!isOrganizationAdmin && departments?.length === 0) {
    return (
      <Button variant={variant} size="sm" icon={icon} iconPosition={iconPosition} disabled title={t("noDepartments")}>
        {t("title")}
      </Button>
    )
  }

  const onClick = () => {
    // an organization without departments: the admin creates one first, where departments are managed
    if (departments?.length === 0) {
      router.push("/dashboard/departments")
      return
    }
    // clicked while the list loads: the dialog opens once it's there
    setOpen(true)
  }

  return (
    <>
      <Button variant={variant} size="sm" icon={icon} iconPosition={iconPosition} onClick={onClick}>
        {t("title")}
      </Button>
      {departments && departments.length > 0 && (
        <NewIssueModal
          open={open}
          onClose={() => setOpen(false)}
          departments={departments}
          followerCandidates={followerCandidates}
          departmentId={departmentId}
          projectId={projectId}
        />
      )}
    </>
  )
}
