// Mock figures for a department's Team tab, until the API counts them.

/**
 * How many of the department's issues assigned to the member aren't Done yet
 * (open or waiting). Derived from the id, so the same member always shows the
 * same figure.
 */
export const mockOpenIssueCount = (memberId: number) => (memberId * 7) % 9
