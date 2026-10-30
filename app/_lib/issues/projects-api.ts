import type { ProjectMemberSchema, ProjectSummarySchema } from "@/sdk/api"
import client from "@/sdk/client"
import { EMPTY_KNOWLEDGE } from "./knowledge-mock"
import { toDateKey } from "./my-work"
import type { ProjectAccess, ProjectMember, ProjectSummary } from "./types"

// Not on the API until the project's Access settings are.
const DEFAULT_ACCESS: ProjectAccess = {
  manageMembers: "admins",
  defaultRole: "MEMBER",
  wholeDepartment: true,
  shareIssues: "members",
  showProjectName: false,
}

/** An API project as cards and pages show it; what the API doesn't have yet is empty. */
export const toProjectSummary = (project: ProjectSummarySchema): ProjectSummary => ({
  id: project.id,
  name: project.name,
  leadDepartment: project.leadDepartment,
  status: project.status,
  description: project.description,
  createdAt: toDateKey(new Date(project.creationTimestamp)),
  startDate: project.startDate,
  endDate: project.endDate,
  members: project.members,
  myRole: project.myRole,
  createdBy: project.creator,
  // TODO: from its issues, once they can be in a project
  departments: [project.leadDepartment],
  issueCounts: { OPEN: 0, WAITING: 0, DONE: 0 },
  health: "empty",
  insight: null,
  access: DEFAULT_ACCESS,
  knowledge: EMPTY_KNOWLEDGE,
})

/** An API member as the Members page shows them; their issues come with the project's own. */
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
  issues: { OPEN: 0, WAITING: 0, DONE: 0 },
  late: 0,
})

export type ProjectChanges = Partial<Pick<ProjectSummary, "name" | "description" | "startDate" | "endDate" | "status">>

/** Saves changes to a project; resolves to the saved project, or `null` if the API refused them. */
export const saveProject = async(projectId: number, changes: ProjectChanges) => {
  try {
    const { status, data } = await client.projects.updateProject({ handler: { targetProjectId: projectId }, ...changes })
    return status === 200 ? data : null
  } catch {
    return null
  }
}

/** Deletes a project; resolves to whether it went. */
export const deleteProject = async(organizationId: number, projectId: number) => {
  try {
    const { status } = await client.projects.deleteProject({ handler: { targetOrganizationId: organizationId }, projectId })
    return status === 200
  } catch {
    return false
  }
}

