import type { ProjectMemberSchema, ProjectOverviewSchema, ProjectSummarySchema } from "@/sdk/api"
import client from "@/sdk/client"
import { toDateKey } from "./my-work"
import { notifyProjectsChanged } from "./project-events"
import type { ProjectActivity, ProjectAttentionItem, ProjectHealth, ProjectMember, ProjectOverdueItem, ProjectOverview, ProjectSummary } from "./types"

const HEALTH: Record<ProjectSummarySchema["health"], ProjectHealth> = {
  AT_RISK: "atRisk",
  ON_TRACK: "onTrack",
  QUIET: "quiet",
  EMPTY: "empty",
}

/** An API project as cards and pages show it; what the API doesn't have yet is empty. */
export const toProjectSummary = (project: ProjectSummarySchema): ProjectSummary => ({
  id: project.id,
  name: project.name,
  leadDepartment: project.leadDepartment,
  status: project.status,
  // typed null by the generated SDK, like every nullable date: a date-time once archived
  archivedAt: project.archivedAt as string | null,
  description: project.description,
  createdAt: toDateKey(new Date(project.creationTimestamp)),
  startDate: project.startDate,
  endDate: project.endDate,
  members: project.members,
  myRole: project.myRole,
  createdBy: project.creator,
  departments: project.departments,
  issueCounts: project.issueCounts,
  health: HEALTH[project.health],
  // TODO: the assistant's note
  insight: null,
  access: {
    manageMembers: project.manageMembers,
    defaultRole: project.defaultRole,
    wholeDepartment: project.wholeDepartment,
    shareIssues: project.shareIssues,
    showProjectName: project.showProjectName,
  },
})

/** An API member as the Members page shows them. */
export const toProjectMember = (member: ProjectMemberSchema): ProjectMember => ({
  id: member.id,
  name: member.name,
  email: member.email,
  avatarColor: member.avatarColor,
  departments: member.departments,
  blocked: member.blocked,
  accountCompleted: member.accountCompleted,
  role: member.role,
  joinedAt: toDateKey(new Date(member.joinedAt)),
  issues: member.issues,
  late: member.late,
})

const toOverdueItem = ({ kind, id, issueId, title, priority, department, due }: ProjectOverviewSchema["overdue"][number]): ProjectOverdueItem =>
  kind === "ISSUE" && priority
    ? { kind: "issue", id, title, priority, department, due }
    : { kind: "checklist", id, issueId, text: title, department, due }

const toActivity = ({ id, kind, actor, at, issueTitle, status }: ProjectOverviewSchema["activity"][number]): ProjectActivity =>
  kind === "STATUS_CHANGED"
    ? { id, actor, at, kind: "statusChanged", issueTitle, status: status ?? "" }
    : { id, actor, at, kind: "movedIntoProject", issueTitle }

const toAttentionItem = (item: ProjectOverviewSchema["attention"][number]): ProjectAttentionItem => {
  const { id, issueId, title, department } = item
  const actor = item.actor ?? ""
  const at = item.at ?? ""
  switch (item.kind) {
    case "OVERDUE":
      return { id, issueId, kind: "overdue", title, department, due: item.due ?? "" }
    case "MENTION":
      return { id, issueId, kind: "mention", title, actor, at }
    case "ASSIGNED":
      return { id, issueId, kind: "assigned", title, actor, at }
    case "CHECKLIST":
      return { id, issueId, kind: "checklist", text: title, department }
  }
}

/** The API's Overview as its sections show it. */
export const toProjectOverview = (overview: ProjectOverviewSchema): ProjectOverview => ({
  progress: overview.progress,
  overdue: overview.overdue.map(toOverdueItem),
  activity: overview.activity.map(toActivity),
  attention: overview.attention.map(toAttentionItem),
  moreAttention: overview.moreAttention,
})

export type ProjectChanges = Partial<Pick<ProjectSummary, "name" | "description" | "startDate" | "endDate" | "status"> & ProjectSummary["access"]>

/** Saves changes to a project; resolves to the saved project, or `null` if the API refused them. */
export const saveProject = async(projectId: number, changes: ProjectChanges) => {
  try {
    const { status, data } = await client.projects.updateProject({ handler: { targetProjectId: projectId }, ...changes })
    if (status !== 200) {
      return null
    }
    notifyProjectsChanged()
    return data
  } catch {
    return null
  }
}

/** Deletes a project; resolves to whether it went. */
export const deleteProject = async(organizationId: number, projectId: number) => {
  try {
    const { status } = await client.projects.deleteProject({ handler: { targetOrganizationId: organizationId }, projectId })
    if (status !== 200) {
      return false
    }
    notifyProjectsChanged()
    return true
  } catch {
    return false
  }
}

