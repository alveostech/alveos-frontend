// Mock fixtures for what an organization member can see, until the API has issue and project access.
import { MOCK_PROJECTS } from "./projects-mock"

/** Open and total issues of a department. */
export const mockDepartmentIssues = (departmentId: number) => {
  const total = 12 + ((departmentId * 7) % 20)
  return { open: Math.round(total * 0.6), total }
}

/** The projects a user is in, and the ones they aren't. Stands in for real project membership. */
export const mockUserProjects = (userId: number) => {
  const projects = MOCK_PROJECTS.map((project) => ({
    id: project.id,
    name: project.name,
    issues: project.issueCounts.OPEN + project.issueCounts.WAITING + project.issueCounts.DONE,
    member: (project.id + userId) % 2 === 0,
  }))
  return {
    member: projects.filter(({ member }) => member),
    other: projects.filter(({ member }) => !member),
  }
}

/** Open issues assigned to a user. Stands in for real assignment counts. */
export const mockUserOpenIssues = (userId: number) => (userId * 5) % 9

/** Issues other departments share with a user. */
export const MOCK_SHARED_ISSUES_COUNT = 2
