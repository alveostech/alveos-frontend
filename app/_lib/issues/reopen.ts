import { useSession } from "@/app/_providers/session-provider"
import type { IssueStatusKind } from "./types"

/** Whether moving from a status of `from` kind to one of `to` kind reopens the issue: out of Done. */
export const isReopening = (from: IssueStatusKind, to: IssueStatusKind) => from === "DONE" && to !== "DONE"

type ReopenableIssue = {
  creatorId: number | null
  assignee: { id: number } | null
  department: { id: number }
}

/**
 * Who can reopen a closed issue, as the API decides it: its assignee, its creator, the admins of its
 * department and the organization's admins. Everyone else can only move it between the other statuses.
 */
export const useCanReopen = () => {
  const { user, memberships, activeOrganizationId } = useSession()
  const membership = memberships.find((candidate) => candidate.organizationId === activeOrganizationId)

  return (issue: ReopenableIssue) => {
    if (!user) {
      return false
    }
    return issue.assignee?.id === user.id
      || issue.creatorId === user.id
      || membership?.role === "ADMIN"
      || (membership?.departmentUsers ?? []).some(({ departmentId, role }) => departmentId === issue.department.id && role === "ADMIN")
  }
}
