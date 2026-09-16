import type { UserWithOrganizationsSchema } from "@/sdk/api"

export type User = Omit<UserWithOrganizationsSchema, "organizationUsers">
export type OrganizationMembership =
  UserWithOrganizationsSchema["organizationUsers"][number]
export type GlobalRole = User["role"]
export type OrgRole = OrganizationMembership["role"]
