// Mock fixtures for what an organization member can see, until the API has these counts.

/** Open and total issues of a department. */
export const mockDepartmentIssues = (departmentId: number) => {
  const total = 12 + ((departmentId * 7) % 20)
  return { open: Math.round(total * 0.6), total }
}

/** Open issues assigned to a user. Stands in for real assignment counts. */
export const mockUserOpenIssues = (userId: number) => (userId * 5) % 9

/** Issues other departments share with a user. */
export const MOCK_SHARED_ISSUES_COUNT = 2
