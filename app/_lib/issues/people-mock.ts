// Mock people of the organisation, for project members, until the API has projects.
import { DEVELOPMENT, OPERATIONS, SUPPORT } from "./mock-config"
import type { DepartmentRef, IssueStatusKind, MockPerson, ProjectMember, ProjectRole } from "./types"

// Only in this directory: no issue mock comes from it.
const FIELD_SERVICE = { id: 4, name: "Field service" }

export const MOCK_PEOPLE: MockPerson[] = [
  { id: 1, name: "Jane Cooper", email: "jane.cooper@acme.test", avatarColor: "BLUE", department: SUPPORT, blocked: false, accountCompleted: true, departmentAdmin: true },
  { id: 2, name: "Sara Kim", email: "sara.kim@acme.test", avatarColor: "PINK", department: SUPPORT, blocked: false, accountCompleted: true, departmentAdmin: true },
  { id: 3, name: "Andrea Pozzi", email: "andrea.pozzi@acme.test", avatarColor: "EMERALD", department: SUPPORT, blocked: false, accountCompleted: true },
  { id: 4, name: "Marco Rossi", email: "marco.rossi@acme.test", avatarColor: "ORANGE", department: DEVELOPMENT, blocked: false, accountCompleted: true, departmentAdmin: true },
  { id: 5, name: "Ana Lungu", email: "ana.lungu@acme.test", avatarColor: "VIOLET", department: OPERATIONS, blocked: false, accountCompleted: true },
  { id: 6, name: "Tom Keller", email: "tom.keller@acme.test", avatarColor: "CYAN", department: OPERATIONS, blocked: false, accountCompleted: true, departmentAdmin: true },
  { id: 7, name: "Luca Bianchi", email: "luca.bianchi@acme.test", avatarColor: "BLUE", department: DEVELOPMENT, blocked: false, accountCompleted: true },
  { id: 8, name: "Eva Novak", email: "eva.novak@acme.test", avatarColor: "PINK", department: DEVELOPMENT, blocked: false, accountCompleted: false },
  { id: 9, name: "Paul Weber", email: "paul.weber@acme.test", avatarColor: "EMERALD", department: DEVELOPMENT, blocked: false, accountCompleted: true },
  { id: 10, name: "Ines Moreau", email: "ines.moreau@acme.test", avatarColor: "ORANGE", department: DEVELOPMENT, blocked: true, accountCompleted: true },
  { id: 11, name: "Karl Jensen", email: "karl.jensen@acme.test", avatarColor: "VIOLET", department: SUPPORT, blocked: false, accountCompleted: true },
  { id: 12, name: "Nora Fischer", email: "nora.fischer@acme.test", avatarColor: "CYAN", department: SUPPORT, blocked: false, accountCompleted: true },
  { id: 13, name: "Pietro Gallo", email: "pietro.gallo@acme.test", avatarColor: "BLUE", department: OPERATIONS, blocked: false, accountCompleted: true },
  { id: 14, name: "Mira Petrescu", email: "mira.petrescu@acme.test", avatarColor: "EMERALD", department: OPERATIONS, blocked: false, accountCompleted: true },
  { id: 15, name: "Monica Orsini", email: "monica.orsini@acme.test", avatarColor: "PINK", department: OPERATIONS, blocked: false, accountCompleted: true, orgAdmin: true },
  { id: 16, name: "Dario Conti", email: "dario.conti@acme.test", avatarColor: "SKY", department: DEVELOPMENT, blocked: false, accountCompleted: true, orgAdmin: true },
  { id: 17, name: "Lena Brandt", email: "lena.brandt@acme.test", avatarColor: "PURPLE", department: SUPPORT, blocked: false, accountCompleted: true },
  { id: 18, name: "Omar Haddad", email: "omar.haddad@acme.test", avatarColor: "CYAN", department: SUPPORT, blocked: false, accountCompleted: false },
  { id: 19, name: "Giulia Ferri", email: "giulia.ferri@acme.test", avatarColor: "ORANGE", department: FIELD_SERVICE, blocked: false, accountCompleted: true, departmentAdmin: true },
  { id: 20, name: "Jonas Weiss", email: "jonas.weiss@acme.test", avatarColor: "BLUE", department: FIELD_SERVICE, blocked: false, accountCompleted: true },
  { id: 21, name: "Radu Stan", email: "radu.stan@acme.test", avatarColor: "EMERALD", department: FIELD_SERVICE, blocked: false, accountCompleted: true },
]

const NO_ISSUES: Record<IssueStatusKind, number> = { OPEN: 0, WAITING: 0, DONE: 0 }

/** A person from `MOCK_PEOPLE`, by name. */
export const mockPerson = (name: string): MockPerson => {
  const person = MOCK_PEOPLE.find((candidate) => candidate.name === name)
  if (!person) {
    throw new Error(`No mock person named ${name}`)
  }
  return person
}

/** A person from `MOCK_PEOPLE`, by name, as a project member with the project's issues assigned to them. */
export const mockMember = (
  name: string,
  role: ProjectRole,
  joinedAt: string,
  issues: Record<IssueStatusKind, number> = NO_ISSUES,
  late = 0,
): ProjectMember => {
  const person = mockPerson(name)
  return { ...person, departments: [person.department], role, joinedAt, issues, late }
}

/** Who sees a project without being a member, and who in each department doesn't see it at all. */
export type ProjectAudience = {
  /** See every project. */
  orgAdmins: MockPerson[]
  /** Admins of the lead department: they see the projects it leads. */
  leadAdmins: MockPerson[]
  /** Per department, people who are neither members nor admins who see it through their role. */
  hidden: { department: DepartmentRef, hidden: number, total: number }[]
}

/** A project's audience from the mock people, until the API has projects. */
export const mockProjectAudience = (members: { id: number }[], leadDepartmentId: number): ProjectAudience => {
  const orgAdmins = MOCK_PEOPLE.filter((person) => person.orgAdmin)
  const leadAdmins = MOCK_PEOPLE.filter((person) => person.departmentAdmin && person.department.id === leadDepartmentId)
  const seesIt = (person: MockPerson) =>
    members.some(({ id }) => id === person.id) || orgAdmins.includes(person) || leadAdmins.includes(person)
  const departments = [...new Map(MOCK_PEOPLE.map(({ department }) => [department.id, department])).values()]
  return {
    orgAdmins,
    leadAdmins,
    hidden: departments.map((department) => {
      const people = MOCK_PEOPLE.filter((person) => person.department.id === department.id)
      return { department, hidden: people.filter((person) => !seesIt(person)).length, total: people.length }
    }),
  }
}
